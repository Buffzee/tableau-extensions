/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "DP1", name: "Daily Pulse",
  codes: [
    {
      title: "Lines", image: "guide-images/hero.png",
      alt: "Orders per day as two lines, first orders and repeat orders.",
      fields: [["Date","DAY(Order Date)"],["KPI","SUM(Orders)"],["Split by","Order Type"]],
      names: [["Repeat order","value of Order Type"],["First order","value of Order Type"]],
      words: [
        {"at":["title"],"where":"Look → Title"},
        {"at":["info"],"where":"Look → Info text"},
        {"at":["events",0,"t"],"where":"Highlights → event 1: text"}
      ],
      set: {"title":"Orders per day","memberColors":{"Repeat order":"#8e9ab5","First order":"#e8503a"},"accent":"#e8503a","info":"Orders placed each day since the new shop opened. A repeat order comes from a customer who has ordered before.","events":[{"d":"2026-08-23","t":"Shop opens"}]}
    },
    {
      title: "Stacked", image: "guide-images/tooltip.png",
      alt: "Tooltip of one Friday with both order types, their shares, the total and the changes.",
      fields: [["Date","DAY(Order Date)"],["KPI","SUM(Orders)"],["Split by","Order Type"]],
      names: [["Repeat order","value of Order Type"],["First order","value of Order Type"]],
      words: [
        {"at":["title"],"where":"Look → Title"},
        {"at":["info"],"where":"Look → Info text"},
        {"at":["events",0,"t"],"where":"Highlights → event 1: text"}
      ],
      set: {"title":"Orders per day","memberColors":{"Repeat order":"#8e9ab5","First order":"#e8503a"},"accent":"#e8503a","info":"Orders placed each day since the new shop opened. A repeat order comes from a customer who has ordered before.","events":[{"d":"2026-08-23","t":"Shop opens"}],"chart":"stack"}
    },
    {
      title: "With events and a 7-day average", image: "guide-images/highlights.png",
      alt: "Lines with two event flags, the highest values, shaded weekends and a bold 7-day average.",
      fields: [["Date","DAY(Order Date)"],["KPI","SUM(Orders)"],["Split by","Order Type"]],
      names: [["Repeat order","value of Order Type"],["First order","value of Order Type"]],
      words: [
        {"at":["title"],"where":"Look → Title"},
        {"at":["info"],"where":"Look → Info text"},
        {"at":["events",0,"t"],"where":"Highlights → event 1: text"},
        {"at":["events",1,"t"],"where":"Highlights → event 2: text"}
      ],
      set: {"title":"Orders per day","memberColors":{"Repeat order":"#8e9ab5","First order":"#e8503a"},"accent":"#e8503a","info":"Orders placed each day since the new shop opened. A repeat order comes from a customer who has ordered before.","events":[{"d":"2026-08-23","t":"Shop opens"},{"d":"2026-09-14","t":"New website"}],"avg7":true}
    }
  ]
};
