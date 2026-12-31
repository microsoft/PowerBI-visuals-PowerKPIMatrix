## 3.2.0.0
* API 5.11.0
* Updated `powerbi-visuals-tools` to 7.1.1, webpack 5, Karma 6 and TypeScript 5
* Replaced TSLint with ESLint (`eslint-plugin-powerbi-visuals`)

## 3.1.2
* Fixed Hyperlink, Image and Sort Order values being matched to the wrong category level after a field is removed and added back. Values now follow the field well order.
* Hyperlinks open only http and https URLs.
* Protected against prototype pollution from report data and saved state.

## 3.1.1
* Conditional loading of `core-js/stable` only for sandbox mode
* `@babel/polyfill` replacement by `core-js/stable`
* Styles optimization

## 3.1.0
* API 2.5.0
* Pop-up chart X Axis type option now works and apply this changes to Sparklines too

## 3.0.0
* API 2.3.0
* Webpack based PBIVIZ
