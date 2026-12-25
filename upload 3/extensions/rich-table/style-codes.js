/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "RT1", name: "Rich Table",
  codes: [
    {
      title: "A summary table", image: "guide-images/hero.png",
      alt: "Four delivery services as a table, with a badge, the steps of each service, the share of the orders as a ring and the on-time rate as a bar.",
      fields: [["Columns","Service, Weight, What happens, MEDIAN(Price), SUM(Orders), AGG(On time)"]],
      names: [["Price","measure"],["Orders","measure"],["On time","measure"],["Pickup point","value of Service"],["Service 1","value of Service"],["Service 2","value of Service"],["Service 3","value of Service"]],
      words: [
        {"at":["cols","Price","label"],"where":"Columns → Price: name on the chart"}
      ],
      set: {"members":{"Pickup point":{"color":"#c9cdd6"},"Service 1":{"color":"#1f2a44"},"Service 2":{"color":"#7c8db5"},"Service 3":{"color":"#e8503a"}},"cols":{"Orders":{"share":true},"Price":{"label":"Median price"},"On time":{"label":"On time","rule":{"dir":"high","bad":"50"}}},"textSize":15}
    },
    {
      title: "A long list with a search box", image: "guide-images/list.png",
      alt: "A list of orders with a search box, the note First 500 rows, and a download button.",
      fields: [["Columns","Order ID, Service, Order Date, SUM(Amount), Status, SUM(Days waiting)"]],
      names: [["Service","field"],["Days waiting","measure"],["Pickup point","value of Service"],["Service 1","value of Service"],["Service 3","value of Service"],["Service 2","value of Service"]],
      words: [
        {"at":["searchHint"],"where":"Long lists → Text in the empty box"},
        {"at":["cols","Days waiting","label"],"where":"Columns → Days waiting: name on the chart"},
        {"at":["cols","Days waiting","suffix"],"where":"Columns → Days waiting: after the number"}
      ],
      set: {"showSearch":true,"searchHint":"Search an order or a status…","showCount":true,"topN":500,"members":{"Pickup point":{"color":"#c9cdd6"},"Service 1":{"color":"#1f2a44"},"Service 2":{"color":"#7c8db5"},"Service 3":{"color":"#e8503a"}},"cols":{"Service":{"kind":"pill"},"Days waiting":{"label":"Waiting","suffix":"days","rule":{"dir":"low","warn":"2","bad":"4"}}},"sort":[{"col":"Days waiting","dir":"desc"}]}
    }
  ]
};
