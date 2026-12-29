/*
 *  Power BI Visualizations
 *
 *  Copyright (c) Microsoft Corporation
 *  All rights reserved.
 *  MIT License
 *
 *  Permission is hereby granted, free of charge, to any person obtaining a copy
 *  of this software and associated documentation files (the ""Software""), to deal
 *  in the Software without restriction, including without limitation the rights
 *  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *  copies of the Software, and to permit persons to whom the Software is
 *  furnished to do so, subject to the following conditions:
 *
 *  The above copyright notice and this permission notice shall be included in
 *  all copies or substantial portions of the Software.
 *
 *  THE SOFTWARE IS PROVIDED *AS IS*, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 *  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 *  THE SOFTWARE.
 */
import "jasmine-jquery";

import { select as d3Select, Selection as ID3Selection } from "d3-selection";
import powerbi from "powerbi-visuals-api";
import { MockISelectionIdBuilder, testDom } from "powerbi-visuals-utils-testutils";

import { comparisonValueColumn } from "../src/columns/comparisonValueColumn";
import {
    IDataRepresentationColumnMapping,
} from "../src/converter/columnMapping/dataRepresentation/dataRepresentationColumnMapping";
import {
    ColumnBasedModelConverter,
} from "../src/converter/data/columnBasedModel/columnBasedModelConverter";
import { DataConverter } from "../src/converter/data/dataConverter";
import { IDataRepresentation } from "../src/converter/data/dataRepresentation/dataRepresentation";
import {
    IDataRepresentationSeries,
} from "../src/converter/data/dataRepresentation/dataRepresentationSeries";
import {
    IDataRepresentationSeriesSet,
} from "../src/converter/data/dataRepresentation/dataRepresentationSeriesSet";
import { RowBasedModelConverter } from "../src/converter/data/rowBasedModel/rowBasedModelConverter";
import { HyperlinkAdapter } from "../src/hyperlink/hyperlinkAdapter";
import { ModalWindowService } from "../src/services/modalWindowService";
import { ScaleService } from "../src/services/scaleService";
import { ColumnMappingState } from "../src/services/state/columnMappingState";
import { SettingsState } from "../src/services/state/settingsState";
import {
    IKPIIndicatorSettings, KPIIndicatorSettings,
} from "../src/settings/descriptors/kpi/kpiIndicatorSettings";
import { SeriesSettings } from "../src/settings/seriesSettings";
import { Settings } from "../src/settings/settings";
import { LazyComponent } from "../src/visualComponent/lazyComponent";
import { IVisualComponent } from "../src/visualComponent/visualComponent";
import { TestWrapper } from "./testWrapper";

describe("Power KPI Matrix", () => {
    describe("static", () => {
        describe("capabilities", () => {
            it("the capabilities should not be empty", () => {
                expect(require("../capabilities.json")).not.toBeEmpty();
            });
        });
    });

    describe("DOM", () => {
        let testWrapper: TestWrapper;

        beforeEach(() => {
            testWrapper = TestWrapper.createWithColumnBasedData();
        });

        it("X axis is continuous", (done) => {
            const continuousPath: string = "M2.8,15.686956521739134L72.43478260869566,52.2L92.3304347826087,2.799999999999997L97" +
            ".30434782608695,15.686956521739134L102.27826086956522,17.834782608695654L117.2,15.686956521739134";
            testWrapper = TestWrapper.createWithColumnBasedAndAxisTypeAdaptedData();
            testWrapper.visualBuilder.updateRenderTimeout(testWrapper.dataView, () => {
                const linePathData = testWrapper.visualBuilder.$linePath.attr("d");
                expect(linePathData).toEqual(continuousPath);
                done();
            });
        });

        it("X axis is categorical", (done) => {
            const categoricalPath: string = "M2.8,15.686956521739134L25.680000000000003,52.2L48.56,2.799999999999997L71" +
            ".44000000000001,15.686956521739134L94.32000000000001,17.834782608695654L117.2,15.686956521739134";
            testWrapper = TestWrapper.createWithColumnBasedAndAxisTypeAdaptedData();
            testWrapper.dataView.metadata.objects = {
                integratedPowerKPI_xAxis: {
                    type: 1,
                },
            };

            testWrapper.visualBuilder.updateRenderTimeout(testWrapper.dataView, () => {
                const linePathData = testWrapper.visualBuilder.$linePath.attr("d");
                expect(linePathData).toEqual(categoricalPath);
                done();
            });
        });

        it("root element should be defined in DOM", (done) => {
            testWrapper.visualBuilder.updateRenderTimeout(testWrapper.dataView, () => {
                expect(testWrapper.visualBuilder.$root).toBeInDOM();

                done();
            });
        });

        it("visual should render cells", (done) => {
            testWrapper.visualBuilder.updateRenderTimeout(testWrapper.dataView, () => {
                expect(testWrapper.visualBuilder.$cells).toBeInDOM();

                done();
            });
        });
    });

    describe("KPIIndicatorSettings", () => {
        let kpiIndicatorSettings: KPIIndicatorSettings;

        beforeEach(() => {
            kpiIndicatorSettings = new KPIIndicatorSettings();
            kpiIndicatorSettings.applySettingToContext();
        });

        describe("getElementByIndex", () => {
            const testSet: string[] = [
                "Power KPI Matrix 1",
                "Power KPI Matrix 2",
                "Power KPI Matrix 3",
                "Power KPI Matrix 4",
                "Power KPI Matrix 5",
            ];

            it("should return the first element", () => {
                const expectedValue: string = testSet[0];
                const actualValue: string = kpiIndicatorSettings.getElementByIndex(testSet, 0);

                expect(actualValue).toBe(expectedValue);
            });

            it("should return the last element", () => {
                const expectedValue: string = testSet[testSet.length - 1];
                const actualValue: string = kpiIndicatorSettings.getElementByIndex(testSet, testSet.length - 1);

                expect(actualValue).toBe(expectedValue);
            });
        });

        describe("getCurrentKPI", () => {
            it("should return the default KPI if KPI value has not been found in the specified KPIs", () => {
                const actualKPI: IKPIIndicatorSettings = kpiIndicatorSettings.getCurrentKPI(-100);

                expect(actualKPI.shape).toBeNull();
                expect(actualKPI.color).toBeNull();
            });

            it("should return KPI if KPI value has been found in the specified KPIs", () => {
                const actualKPI: IKPIIndicatorSettings = kpiIndicatorSettings.getCurrentKPI(2);

                expect(actualKPI.shape).toBeDefined();
                expect(actualKPI.color).toBeDefined();
            });
        });
    });

    describe("Data Converter", () => {
        describe("Column-based data", () => {
            let converter: ColumnBasedModelConverter;

            beforeEach(() => {
                converter = new ColumnBasedModelConverter(() => {
                    return new MockISelectionIdBuilder();
                });
            });

            it("should not throw exceptions if dataView is undefined", () => {
                expect(() => {
                    converter.convert({
                        columnMapping: undefined,
                        dataView: undefined,
                        settings: undefined,
                        settingsState: new SettingsState(),
                        viewMode: powerbi.ViewMode.Edit,
                        viewport: undefined,
                    });
                }).not.toThrow();
            });
        });

        describe("Row-based data", () => {
            let converter: RowBasedModelConverter;

            beforeEach(() => {
                converter = new RowBasedModelConverter(() => {
                    return new MockISelectionIdBuilder();
                });
            });

            it("should not throw exceptions if dataView is undefined", () => {
                expect(() => {
                    converter.convert({
                        columnMapping: undefined,
                        dataView: undefined,
                        settings: undefined,
                        settingsState: new SettingsState(),
                        viewMode: powerbi.ViewMode.Edit,
                        viewport: undefined,
                    });
                }).not.toThrow();
            });

            describe("getColumnValues", () => {
                it("should order values of a role by the field well order, not by the query order", () => {
                    // "Link Text" was removed and added back, so it is the last column of the query
                    const columns: any[] = [
                        { displayName: "Category", roles: { category: true }, rolesIndex: { category: [0] } },
                        { displayName: "Subcat Link", roles: { hyperlink: true }, rolesIndex: { hyperlink: [1] } },
                        { displayName: "Cat Link", roles: { hyperlink: true }, rolesIndex: { hyperlink: [2] } },
                        { displayName: "Link Text", roles: { hyperlink: true }, rolesIndex: { hyperlink: [0] } },
                    ];

                    const columnValues = (converter as any).getColumnValues(
                        columns,
                        ["KPI", "https://onedrive.com", "https://microsoft.com", "https://skype.com"],
                    );

                    expect(Object.keys(columnValues.hyperlink)).toEqual(["Link Text", "Subcat Link", "Cat Link"]);
                    expect(columnValues.hyperlink["Link Text"].value).toBe("https://skype.com");
                });

                it("should keep the query order if rolesIndex is not specified", () => {
                    const columns: any[] = [
                        { displayName: "B", roles: { hyperlink: true } },
                        { displayName: "A", roles: { hyperlink: true } },
                    ];

                    const columnValues = (converter as any).getColumnValues(columns, ["b", "a"]);

                    expect(Object.keys(columnValues.hyperlink)).toEqual(["B", "A"]);
                });

                it("should keep the query order of the Actual Value columns, even if rolesIndex differs", () => {
                    const columns: any[] = [
                        { displayName: "Sales", format: "0.0,,\"M\"", roles: { actualValue: true }, rolesIndex: { actualValue: [1] } },
                        { displayName: "Profit", format: "0.0,\"K\"", roles: { actualValue: true }, rolesIndex: { actualValue: [0] } },
                    ];

                    const columnValues = (converter as any).getColumnValues(columns, [1, 2]);

                    expect(Object.keys(columnValues.actualValue)).toEqual(["Sales", "Profit"]);
                    expect(columnValues.actualValue.Sales.format).toBe("0.0,,\"M\"");
                    expect(columnValues.actualValue.Profit.format).toBe("0.0,\"K\"");
                });
            });

            describe("deepSearchSeries", () => {
                it("should find nodes properly if there're duplicates on the same level", () => {
                    const powebiTest: IDataRepresentationSeries = {
                        axisValue: undefined,
                        axisValues: undefined,
                        children: undefined,
                        childrenSet: {},
                        level: 1,
                        name: "powebiTest",
                    };

                    const powebiTest1: IDataRepresentationSeries = {
                        axisValue: undefined,
                        axisValues: undefined,
                        children: undefined,
                        childrenSet: {},
                        level: 1,
                        name: "powebiTest1",
                    };

                    const seriesSet: IDataRepresentationSeriesSet = {
                        test: {
                            axisValue: undefined,
                            axisValues: undefined,
                            children: undefined,
                            childrenSet: {
                                powerbi: powebiTest,
                            },
                            level: 0,
                            name: "test",
                        },
                        test1: {
                            axisValue: undefined,
                            axisValues: undefined,
                            children: undefined,
                            childrenSet: {
                                powerbi: powebiTest1,
                            },
                            level: 0,
                            name: "test1",
                        },
                    };

                    expect(converter.deepSearchSeries(seriesSet, ["test", "powerbi"])).toBe(powebiTest);
                });

                it("should return null if seriesSet is not defined", () => {
                    expect(converter.deepSearchSeries(null, [])).toBeNull();
                });

                it("should return null if seriesSet does not contain a required series", () => {
                    const seriesSet: IDataRepresentationSeriesSet = {
                        test: {
                            axisValue: undefined,
                            axisValues: undefined,
                            children: undefined,
                            childrenSet: {
                                powerbi: {
                                    axisValue: undefined,
                                    axisValues: undefined,
                                    children: undefined,
                                    childrenSet: {},
                                    level: 1,
                                    name: "powebiTest",
                                },
                            },
                            level: 0,
                            name: "test",
                        },
                    };

                    expect(converter.deepSearchSeries(seriesSet, ["pbi", "desktop"])).toBeNull();
                });
            });
        });
    });

    describe("Prototype pollution", () => {
        const names: string[] = ["__proto__", "constructor"];

        let objectPrototypePropertyNames: string[];
        let objectPropertyNames: string[];

        beforeEach(() => {
            objectPrototypePropertyNames = Object.getOwnPropertyNames(Object.prototype);
            objectPropertyNames = Object.getOwnPropertyNames(Object);
        });

        afterEach(() => {
            // Cleans up after vulnerable code so that other specs are not affected
            removeAddedProperties(Object.prototype, objectPrototypePropertyNames);
            removeAddedProperties(Object, objectPropertyNames);
        });

        describe("DataConverter", () => {
            it("row-based converter should keep categories named __proto__ and constructor as own series", () => {
                const dataRepresentation: IDataRepresentation = convertCategories(
                    new RowBasedModelConverter(() => {
                        return new MockISelectionIdBuilder();
                    }),
                    createDataViewWithCategories(names, true),
                    undefined,
                );

                expect(Object.getOwnPropertyNames(Object.prototype)).toEqual(objectPrototypePropertyNames);
                expect(Object.getOwnPropertyNames(Object)).toEqual(objectPropertyNames);

                expect(Object.keys(dataRepresentation.series).sort()).toEqual(names);
                expect(getSeriesNames(dataRepresentation.seriesArray)).toEqual(names);

                names.forEach((category: string) => {
                    expect(dataRepresentation.series[category].hyperlink).toBe(getTestHyperlink(category));
                });
            });

            it("column-based converter should keep categories named __proto__ and constructor as own series", () => {
                const dataRepresentation: IDataRepresentation = convertCategories(
                    new ColumnBasedModelConverter(() => {
                        return new MockISelectionIdBuilder();
                    }),
                    createDataViewWithCategories(names, false),
                    { Actual: {} },
                );

                expect(Object.getOwnPropertyNames(Object.prototype)).toEqual(objectPrototypePropertyNames);
                expect(Object.getOwnPropertyNames(Object)).toEqual(objectPropertyNames);

                expect(Object.keys(dataRepresentation.series).sort()).toEqual(["Actual", ...names]);
                expect(getSeriesNames(dataRepresentation.seriesArray)).toEqual(["Actual"]);
            });

            it("column-based converter should keep actual value columns named __proto__ and constructor as own series", () => {
                const columns: powerbi.DataViewMetadataColumn[] = [
                    createColumn("Date", "date", { dateTime: true }),
                    ...names.map((name: string) => {
                        return createColumn(name, "actualValue", { numeric: true });
                    }),
                ];

                const dataRepresentation: IDataRepresentation = convertCategories(
                    new ColumnBasedModelConverter(() => {
                        return new MockISelectionIdBuilder();
                    }),
                    {
                        metadata: { columns },
                        table: { columns, rows: [[new Date(2020, 0, 1), 1, 2]] },
                    },
                    new ColumnMappingState().applyDefaultRows(names).getColumnMapping(),
                );

                expect(Object.getOwnPropertyNames(Object.prototype)).toEqual(objectPrototypePropertyNames);
                expect(Object.getOwnPropertyNames(Object)).toEqual(objectPropertyNames);

                expect(getSeriesNames(dataRepresentation.seriesArray)).toEqual(names);

                names.forEach((name: string, nameIndex: number) => {
                    expect(dataRepresentation.series[name].currentValue).toBe(nameIndex + 1);
                });
            });

            it("column-based converter should bind metric-specific settings to the measure, not to the table row at its position", () => {
                const profitColumn: powerbi.DataViewMetadataColumn = {
                    ...createColumn("Profit", "actualValue", { numeric: true }),
                    objects: { kpiIndicatorValue: { isShown: false } },
                };

                const columns: powerbi.DataViewMetadataColumn[] = [
                    createColumn("Date", "date", { dateTime: true }),
                    createColumn("Sales", "actualValue", { numeric: true }),
                    profitColumn,
                ];

                // Settings of another metric that the host matched to the first table row (bug 2585283)
                const rows: any[] = [[new Date(2020, 0, 1), 1, 2]];
                rows[0].objects = [{ kpiIndicatorValue: { isShown: false } }];

                const dataRepresentation: IDataRepresentation = convertCategories(
                    new ColumnBasedModelConverter(() => {
                        return new MockISelectionIdBuilder();
                    }),
                    {
                        metadata: { columns },
                        table: { columns, rows },
                    },
                    new ColumnMappingState().applyDefaultRows(["Sales", "Profit"]).getColumnMapping(),
                );

                expect(dataRepresentation.series.Sales.settings.kpiIndicatorValue.isShown).toBe(true);
                expect(dataRepresentation.series.Profit.settings.kpiIndicatorValue.isShown).toBe(false);
            });
        });

        describe("ColumnMappingState", () => {
            it("should keep rows named __proto__ and constructor as own rows", () => {
                const columnMappingState: ColumnMappingState = new ColumnMappingState();

                mapComparisonValues(columnMappingState, names);

                expect(Object.getOwnPropertyNames(Object.prototype)).toEqual(objectPrototypePropertyNames);
                expect(Object.getOwnPropertyNames(Object)).toEqual(objectPropertyNames);

                expect(Object.keys(columnMappingState.getColumnMapping()).sort()).toEqual(names);
                expect(getComparisonValues(columnMappingState, names)).toEqual(["__proto__ target", "constructor target"]);
            });

            it("should save and restore rows named __proto__ and constructor", () => {
                const rowNames: string[] = ["Sales", ...names];
                const columnMappingState: ColumnMappingState = new ColumnMappingState();
                const restoredColumnMappingState: ColumnMappingState = new ColumnMappingState();

                // A plain object, like a saved state after JSON.parse
                columnMappingState.parse({ Sales: { [comparisonValueColumn.name]: "Sales target" } });
                mapComparisonValues(columnMappingState, names);

                restoredColumnMappingState.parse(JSON.parse(columnMappingState.save()[0].properties.columnMapping));

                expect(Object.getOwnPropertyNames(Object.prototype)).toEqual(objectPrototypePropertyNames);
                expect(Object.getOwnPropertyNames(Object)).toEqual(objectPropertyNames);

                expect(Object.keys(restoredColumnMappingState.getColumnMapping()).sort()).toEqual(rowNames);
                expect(getComparisonValues(restoredColumnMappingState, rowNames))
                    .toEqual(["Sales target", "__proto__ target", "constructor target"]);
            });
        });

        describe("SettingsState", () => {
            it("should not return inherited properties as series settings", () => {
                const settingsState: SettingsState = new SettingsState();

                settingsState.parse(undefined);

                names.forEach((seriesName: string) => {
                    expect(settingsState.getSeriesSettings(seriesName)).toBeUndefined();
                });
            });

            it("should save and restore settings of series named __proto__ and constructor", () => {
                const seriesSettings: SeriesSettings = SeriesSettings.getDefault() as SeriesSettings;
                const expectedSeriesSettings: powerbi.DataViewObjects = JSON.parse(JSON.stringify(seriesSettings));
                const settingsState: SettingsState = new SettingsState();
                const restoredSettingsState: SettingsState = new SettingsState();

                settingsState.parse(undefined);

                names.forEach((seriesName: string) => {
                    settingsState.setSeriesSettings(seriesName, seriesSettings);
                });

                expect(settingsState.hasBeenUpdated).toBe(true);

                restoredSettingsState.parse(JSON.parse(settingsState.save()[0].properties.settings));

                names.forEach((seriesName: string) => {
                    expect(restoredSettingsState.getSeriesSettings(seriesName)).toEqual(expectedSeriesSettings);
                });
            });
        });
    });

    describe("HyperlinkAdapter", () => {
        let hyperlinkAdapter: HyperlinkAdapter;
        let host: jasmine.SpyObj<powerbi.extensibility.visual.IVisualHost>;

        beforeEach(() => {
            host = jasmine.createSpyObj<powerbi.extensibility.visual.IVisualHost>("host", ["launchUrl"]);

            hyperlinkAdapter = new HyperlinkAdapter();
            hyperlinkAdapter.host = host;

            spyOn(window, "open");
        });

        it("should open https links via host.launchUrl", () => {
            const hyperlink: string = "https://example.com/report?id=1";

            hyperlinkAdapter.open(hyperlink);

            expect(host.launchUrl).toHaveBeenCalledWith(hyperlink);
            expect(window.open).not.toHaveBeenCalled();
        });

        it("should open http links via host.launchUrl", () => {
            // tslint:disable-next-line:no-http-string
            const hyperlink: string = "http://example.com/";

            hyperlinkAdapter.open(hyperlink);

            expect(host.launchUrl).toHaveBeenCalledWith(hyperlink);
            expect(window.open).not.toHaveBeenCalled();
        });

        [
            "javascript:alert(1)",
            " JAVASCRIPT:alert(1)",
            "data:text/html,<script>alert(1)</script>",
            "vbscript:msgbox(1)",
            "file:///C:/Windows/win.ini",
            "/relative/path",
            "",
            null,
        ].forEach((hyperlink: string) => {
            it(`should not open "${hyperlink}"`, () => {
                hyperlinkAdapter.open(hyperlink);

                expect(host.launchUrl).not.toHaveBeenCalled();
                expect(window.open).not.toHaveBeenCalled();
            });
        });

        it("should not throw exceptions if host is undefined", () => {
            hyperlinkAdapter.host = undefined;

            expect(() => {
                hyperlinkAdapter.open("https://example.com/");
            }).not.toThrow();
        });
    });

    describe("ScaleService", () => {
        let scaleService: ScaleService;

        beforeEach(() => {
            scaleService = new ScaleService();
        });

        it("should return viewport without any scale if element isn't specified", () => {
            const scale: powerbi.IViewport = scaleService.getScale();

            expect(scale.width).toBe(1);
            expect(scale.height).toBe(1);
        });

        it("should return viewport without any scale if element doesn't have `scale` style", () => {
            scaleService.element = testDom("100px", "100px").get(0);

            const scale: powerbi.IViewport = scaleService.getScale();

            expect(scale.width).toBeGreaterThan(0);
            expect(scale.height).toBeGreaterThan(0);
        });

        afterEach(() => {
            scaleService.destroy();
        });
    });

    describe("components", () => {
        describe("ModalWindowService", () => {
            let modalWindowService: ModalWindowService;
            let settings: Settings;

            beforeEach(() => {
                modalWindowService = new ModalWindowService({
                    componentCreators: [],
                    element: getTestDOMElement(),
                });

                settings = Settings.getDefault() as Settings;
            });

            it("should change background color to black", () => {
                const color: string = "black";

                settings.popOutGeneralSettings.backgroundColor = color;

                spyOn(modalWindowService as any, "updateBackgroundColor");

                modalWindowService.render({
                    settings,
                    viewport: {
                        height: 300,
                        width: 300,
                    },
                });

                expect((modalWindowService as any).updateBackgroundColor).toHaveBeenCalledWith(
                    jasmine.any(Object),
                    color,
                );
            });

            it("should be hidden if pop-out is turned off at Format Panel", () => {
                settings.popOutGeneralSettings.show = false;

                modalWindowService.render({
                    settings,
                    viewport: {
                        height: 300,
                        width: 300,
                    },
                });

                expect(modalWindowService.isShown).toBeFalsy();
            });

            it("should be visible if pop-out is turned on at Format Panel", () => {
                settings.popOutGeneralSettings.show = true;

                modalWindowService.render({
                    settings,
                    viewport: {
                        height: 300,
                        width: 300,
                    },
                });

                expect(modalWindowService.isShown).toBeTruthy();
            });
        });

        describe("LazyComponent", () => {
            class LazyTestVisualComponent extends LazyComponent {
                public createInstance() {
                    return {
                        clear: () => {
                            // Mock
                        },
                        destroy: () => {
                            // Mock
                        },
                        render: () => {
                            // Mock
                        },
                    } as IVisualComponent;
                }
            }

            it("TestVisualComponent should not be created", () => {
                const lazyTestVisualComponent: LazyTestVisualComponent = new LazyTestVisualComponent(null);

                spyOn(lazyTestVisualComponent, "createInstance").and.callThrough();

                expect(lazyTestVisualComponent.createInstance).not.toHaveBeenCalled();
            });

            it("TestVisualComponent should be created if render method is called", () => {
                const lazyTestVisualComponent: LazyTestVisualComponent = new LazyTestVisualComponent(null);

                spyOn(lazyTestVisualComponent, "createInstance").and.callThrough();

                lazyTestVisualComponent.render(null);

                expect(lazyTestVisualComponent.createInstance).toHaveBeenCalled();
            });
        });
    });
});

function getTestDOMElement(): ID3Selection<any, any, any, any> {
    return d3Select(testDom("1024", "1280").get(0));
}

function createDataViewWithCategories(categories: string[], hasMetricNameColumn: boolean): powerbi.DataView {
    const columns: powerbi.DataViewMetadataColumn[] = [
        createColumn("Category", "category", { text: true }),
        createColumn("Hyperlink", "hyperlink", { text: true }),
        createColumn("Date", "date", { dateTime: true }),
        createColumn("Actual", "actualValue", { numeric: true }),
    ];

    if (hasMetricNameColumn) {
        columns.push(createColumn("Metric", "rowBasedMetricNameColumn", { text: true }));
    }

    const rows: powerbi.DataViewTableRow[] = categories.map((category: string) => {
        const row: powerbi.DataViewTableRow = [category, getTestHyperlink(category), new Date(2020, 0, 1), 1];

        if (hasMetricNameColumn) {
            row.push(category);
        }

        return row;
    });

    return {
        metadata: { columns },
        table: { columns, rows },
    };
}

function createColumn(
    displayName: string,
    roleName: string,
    type: powerbi.ValueTypeDescriptor,
): powerbi.DataViewMetadataColumn {
    return {
        displayName,
        queryName: `Table.${displayName}`,
        roles: { [roleName]: true },
        type,
    };
}

function convertCategories(
    converter: DataConverter,
    dataView: powerbi.DataView,
    columnMapping: IDataRepresentationColumnMapping,
): IDataRepresentation {
    const settingsState: SettingsState = new SettingsState();

    settingsState.parse(undefined);

    return converter.convert({
        columnMapping,
        dataView,
        settings: (Settings.getDefault() as Settings).parse(dataView),
        settingsState,
        viewMode: powerbi.ViewMode.Edit,
        viewport: { height: 300, width: 300 },
    });
}

function getSeriesNames(seriesArray: IDataRepresentationSeries[]): string[] {
    return seriesArray
        .map((series: IDataRepresentationSeries) => {
            return series.name;
        })
        .sort();
}

function getTestHyperlink(category: string): string {
    return `https://example.com/${category}`;
}

function mapComparisonValues(columnMappingState: ColumnMappingState, rowNames: string[]): void {
    rowNames.forEach((rowName: string) => {
        columnMappingState
            .setRow(rowName)
            .setCurrentRowName(rowName)
            .setColumn(comparisonValueColumn.name, `${rowName} target`);
    });
}

function getComparisonValues(columnMappingState: ColumnMappingState, rowNames: string[]): string[] {
    return rowNames.map((rowName: string) => {
        return columnMappingState
            .setCurrentRowName(rowName)
            .getSelectedValueByColumnName(comparisonValueColumn.name);
    });
}

function removeAddedProperties(target: any, originalPropertyNames: string[]): void {
    Object.getOwnPropertyNames(target)
        .filter((propertyName: string) => {
            return originalPropertyNames.indexOf(propertyName) === -1;
        })
        .forEach((propertyName: string) => {
            delete target[propertyName];
        });
}
