/**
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

import powerbi from "powerbi-visuals-api";

export class HyperlinkAdapter {
    // eslint-disable-next-line powerbi-visuals/no-http-string
    private static allowedProtocols: string[] = ["http:", "https:"];

    // Hyperlinks come from report data, so only absolute http(s) URLs are passed on to the host
    private static getSafeUrl(hyperlink: string): string {
        if (!hyperlink) {
            return null;
        }

        try {
            const url: URL = new URL(hyperlink);

            return HyperlinkAdapter.allowedProtocols.indexOf(url.protocol) === -1
                ? null
                : url.href;
        } catch (_) {
            return null;
        }
    }

    private hostServices: powerbi.extensibility.visual.IVisualHost;

    public set host(host: powerbi.extensibility.visual.IVisualHost) {
        this.hostServices = host;
    }

    public open(hyperlink: string): void {
        const url: string = HyperlinkAdapter.getSafeUrl(hyperlink);

        if (url && this.hostServices && this.hostServices.launchUrl) {
            this.hostServices.launchUrl(url);
        }
    }
}
