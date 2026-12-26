/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "KC1", name: "KPI Card + Info",
  codes: [
    {
      title: "Four cards", image: "guide-images/code-cards.png",
      alt: "Four cards: sales, orders, average order value and profit margin, each with a trend line.",
      fields: [["Date","DAY(Order Date)"],["Measures","SUM(Sales), SUM(Orders), SUM(Profit)"]],
      names: [["Sales","measure"],["Orders","measure"],["Profit","measure"]],
      words: [
        {"at":["measures","SUM(Sales)","info"],"where":"Cards → Sales: info text"},
        {"at":["measures","SUM(Orders)","info"],"where":"Cards → Orders: info text"},
        {"at":["calcs",0,"label"],"where":"Cards → calculation 1: name on the chart"},
        {"at":["calcs",0,"info"],"where":"Cards → calculation 1: info text"},
        {"at":["calcs",1,"label"],"where":"Cards → calculation 2: name on the chart"},
        {"at":["calcs",1,"info"],"where":"Cards → calculation 2: info text"}
      ],
      set: {"measures":{"SUM(Sales)":{"label":"Sales","color":"#2a78d6","info":"Total value of all orders in the period, before returns."},"SUM(Orders)":{"label":"Orders","color":"#1baf7a","info":"Number of orders placed. One customer can place more than one order."},"SUM(Profit)":{"hidden":true}},"calcs":[{"id":"aov","label":"Avg Order Value","formula":"[Sales] / [Orders]","format":"number","decimals":"1","color":"#6250d6","info":"Sales ÷ Orders: how much one order is worth on average."},{"id":"margin","label":"Profit Margin","formula":"[Profit] / [Sales]","format":"percent","color":"#eb6834","info":"Profit ÷ Sales: the share of sales left after costs.\nHigher is better."}],"switchPeriods":["mtd","lastmonth","ytd"]}
    },
    {
      title: "Two wide cards", image: "guide-images/summary.png",
      alt: "Two wide cards, customers and orders. Each has a large number, a line under it, a trend with its peak, and a bar with two parts.",
      fields: [["Date","DAY(Order Date)"],["Measures","SUM(Customers), SUM(Orders), SUM(Ordered once), SUM(Ordered again), SUM(Web shop), SUM(Store)"]],
      names: [["Customers","measure"],["Orders","measure"],["Ordered once","measure"],["Ordered again","measure"],["Web shop","measure"],["Store","measure"]],
      words: [
        {"at":["measures","SUM(Customers)","label"],"where":"Cards → Customers: name on the chart"},
        {"at":["measures","SUM(Customers)","sub"],"where":"Cards → Customers: small text"},
        {"at":["measures","SUM(Customers)","sparkText"],"where":"Cards → Customers: text under the trend"},
        {"at":["measures","SUM(Customers)","partsTitle"],"where":"Cards → Customers: title of the split bar"},
        {"at":["measures","SUM(Orders)","sub"],"where":"Cards → Orders: small text"},
        {"at":["measures","SUM(Orders)","sparkText"],"where":"Cards → Orders: text under the trend"},
        {"at":["measures","SUM(Orders)","partsTitle"],"where":"Cards → Orders: title of the split bar"}
      ],
      set: {"period":"total","switcher":false,"secondary":false,"showRange":false,"statusIcon":false,"sparkline":"days","cardAccent":"mark","valueWeight":"800","labelSize":14,"detailSize":12,"measures":{"SUM(Customers)":{"chartPlace":"side","sparkNote":true,"foot":true,"partsShow":"share","label":"Customers who ordered","color":"#e8503a","numberTint":true,"sub":"each customer counted once","sparkText":"daily since the opening","partsTitle":"Came back?","parts":[{"key":"SUM(Ordered once)","label":"Ordered once","color":"#e8503a"},{"key":"SUM(Ordered again)","label":"Ordered again","color":"#f4a492"}]},"SUM(Orders)":{"chartPlace":"side","sparkNote":true,"foot":true,"partsShow":"share","label":"Orders","color":"#1f2a44","sub":"{[Orders] / [Customers]} orders per customer","sparkText":"daily since the opening","partsTitle":"Where","parts":[{"key":"SUM(Web shop)","label":"Web shop","color":"#8e9ab5"},{"key":"SUM(Store)","label":"Store","color":"#e8503a"}]},"SUM(Ordered once)":{"hidden":true},"SUM(Ordered again)":{"hidden":true},"SUM(Web shop)":{"hidden":true},"SUM(Store)":{"hidden":true}}}
    },
    {
      title: "Low cards with a second fact", image: "guide-images/second-fact.png",
      alt: "Two low cards. Beside each number stands a second one: customers who ordered again, and orders in the store.",
      fields: [["Date","DAY(Order Date)"],["Measures","SUM(Customers), SUM(Orders), SUM(Ordered once), SUM(Ordered again), SUM(Web shop), SUM(Store)"]],
      names: [["Customers","measure"],["Orders","measure"],["Ordered once","measure"],["Ordered again","measure"],["Web shop","measure"],["Store","measure"]],
      words: [
        {"at":["measures","SUM(Customers)","label"],"where":"Cards → Customers: name on the chart"},
        {"at":["measures","SUM(Customers)","sub"],"where":"Cards → Customers: line under the number"},
        {"at":["measures","SUM(Customers)","sideName"],"where":"Cards → Customers: name of the second fact"},
        {"at":["measures","SUM(Customers)","sideSub"],"where":"Cards → Customers: line under the second fact"},
        {"at":["measures","SUM(Orders)","label"],"where":"Cards → Orders: name on the chart"},
        {"at":["measures","SUM(Orders)","sub"],"where":"Cards → Orders: line under the number"},
        {"at":["measures","SUM(Orders)","sideName"],"where":"Cards → Orders: name of the second fact"},
        {"at":["measures","SUM(Orders)","sideSub"],"where":"Cards → Orders: line under the second fact"}
      ],
      set: {"period": "total", "switcher": false, "secondary": false, "showRange": false, "statusIcon": false, "chartType": "none", "cardAccent": "mark", "valueWeight": "800", "labelSize": 15, "detailSize": 12, "measures": {"SUM(Customers)": {"label": "Customers who ordered", "color": "#1f2a44", "format": "number", "sub": "each customer counted once", "sideName": "Ordered again", "sideNumber": "{Ordered again}", "sideSub": "{[Ordered again] / [Customers] %} of customers"}, "SUM(Orders)": {"label": "Orders", "color": "#e8503a", "format": "number", "numberTint": true, "sub": "{[Web shop] / [Orders] %} in the web shop", "sideName": "In the store", "sideNumber": "{Store}", "sideSub": "paid at the counter"}, "SUM(Ordered once)": {"hidden": true}, "SUM(Ordered again)": {"hidden": true}, "SUM(Web shop)": {"hidden": true}, "SUM(Store)": {"hidden": true}}}
    }
  ]
};
