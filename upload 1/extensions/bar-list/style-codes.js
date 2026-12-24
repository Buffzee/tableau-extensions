/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "BL1", name: "Bar List Plus",
  codes: [
    {
      title: "Bars, a color per member", image: "guide-images/code-bars.png",
      alt: "Five bars, one per order status, each in its own color.",
      fields: [["Category","Order Status"],["Measures","SUM(Orders), SUM(Sales)"]],
      names: [["Delivered","value of Order Status"],["On the way","value of Order Status"],["Packing","value of Order Status"],["Returned","value of Order Status"],["Cancelled","value of Order Status"]],
      words: [
        {"at":["title"],"where":"Look → Title"}
      ],
      set: {"colorMode":"category","memberColors":{"Delivered":"#22a35a","On the way":"#2a78d6","Packing":"#f0a43a","Returned":"#8b5fd3","Cancelled":"#e5484d"},"memberNotes":{"Returned":"Sent back within 30 days, for any reason."},"thickness":"custom","barSize":16,"corners":"rounded","title":"Orders by status","titleAlign":"left","switcher":false,"chart":"bars"}
    },
    {
      title: "Donut", image: "guide-images/donut.png",
      alt: "Donut of orders by status with the names and values on the right. On the way is pointed at, so the middle shows its value.",
      fields: [["Category","Order Status"],["Measures","SUM(Orders), SUM(Sales)"]],
      names: [["Delivered","value of Order Status"],["On the way","value of Order Status"],["Packing","value of Order Status"],["Returned","value of Order Status"],["Cancelled","value of Order Status"]],
      words: [
        {"at":["title"],"where":"Look → Title"},
        {"at":["info"],"where":"Look → Info text"}
      ],
      set: {"colorMode":"category","memberColors":{"Delivered":"#22a35a","On the way":"#2a78d6","Packing":"#f0a43a","Returned":"#8b5fd3","Cancelled":"#e5484d"},"memberNotes":{"Returned":"Sent back within 30 days, for any reason."},"thickness":"custom","barSize":16,"corners":"rounded","title":"Orders by status","titleAlign":"left","info":"Orders placed this month, by where they are now. Each order is counted once.","switcher":false,"chart":"donut"}
    },
    {
      title: "Your own order", image: "guide-images/my-order.png",
      alt: "Order sizes from Small to Extra large, from light to dark blue.",
      fields: [["Category","Order Size"],["Measures","SUM(Orders)"]],
      names: [["Large","value of Order Size"],["Medium","value of Order Size"],["Small","value of Order Size"],["Extra large","value of Order Size"]],
      words: [],
      set: {"colorMode":"category","sort":"manual","memberOrder":["Small","Medium","Large","Extra large"],"memberColors":{"Small":"#b9d3f3","Medium":"#6ba1e0","Large":"#2765b5","Extra large":"#123a6e"},"thickness":"thick","corners":"slight","titleAlign":"left"}
    },
    {
      title: "Bars split by a second field", image: "guide-images/breakdown.png",
      alt: "Orders by region, each bar split by order status.",
      fields: [["Category","Region"],["Breakdown","Order Status"],["Measures","SUM(Orders)"]],
      names: [["Delivered","value of Order Status"],["On the way","value of Order Status"],["Packing","value of Order Status"],["Returned","value of Order Status"],["Cancelled","value of Order Status"]],
      words: [],
      set: {"memberColors":{"Delivered":"#22a35a","On the way":"#2a78d6","Packing":"#f0a43a","Returned":"#8b5fd3","Cancelled":"#e5484d"},"breakOrder":["Delivered","On the way","Packing","Returned","Cancelled"],"thickness":"thick","corners":"slight","titleAlign":"left"}
    }
  ]
};
