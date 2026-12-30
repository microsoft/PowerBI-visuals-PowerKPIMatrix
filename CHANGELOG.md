## 3.1.3
* Fixed metric-specific formatting of one metric showing on another metric after the report is saved (column-based data model). The formatting is now bound to the metric's measure instead of the table row at the metric's position. Metric-specific formatting set with an earlier version in a column-based matrix must be set again.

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
