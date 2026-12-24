/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "IC1", name: "Insight Cards",
  codes: [
    {
      title: "Four cards", image: "guide-images/hero.png",
      alt: "Four insights about a shop as cards. The last one is an alert with the label Needs attention.",
      fields: [["Insights","AGG(Insight 1), AGG(Insight 2), AGG(Insight 3), AGG(Insight 4)"]],
      names: [["Insight 1","measure"],["Insight 2","measure"],["Insight 3","measure"],["Insight 4","measure"]],
      words: [
        {"at":["info"],"where":"Title → Info text"},
        {"at":["items","Insight 1","title"],"where":"Insights → Insight 1: title"},
        {"at":["items","Insight 2","title"],"where":"Insights → Insight 2: title"},
        {"at":["items","Insight 3","title"],"where":"Insights → Insight 3: title"},
        {"at":["items","Insight 4","title"],"where":"Insights → Insight 4: title"},
        {"at":["items","Insight 4","note"],"where":"Insights → Insight 4: note"},
        {"at":["items","Insight 4","rule","text"],"where":"Insights → Insight 4: text"}
      ],
      set: {"info":"The four things worth knowing about the shop today. The numbers follow the filters of the dashboard.","items":{"Insight 1":{"title":"Online leads","icon":"shopping-cart","color":"#e8503a"},"Insight 2":{"title":"Lost at the checkout","icon":"filter-x","color":"#7c5cd6"},"Insight 3":{"title":"Delivered on time","icon":"truck","color":"#22a35a"},"Insight 4":{"title":"Returns waiting","icon":"hourglass","color":"#f0a43a","note":"A return waits until the shop has checked the parcel.","rule":{"src":"t1","op":"gt","v":"0","color":"#e5484d","text":"Needs attention"}}}}
    },
    {
      title: "With a bar for a target", image: "guide-images/measure.png",
      alt: "The first card shows a bar at 80%: orders out of the target.",
      fields: [["Insights","AGG(Insight 1), AGG(Insight 2), AGG(Insight 3), AGG(Insight 4)"],["Numbers","SUM(Orders), SUM(Target), AGG(On-time Rate), SUM(Waiting Returns)"]],
      names: [["Insight 1","measure"],["Insight 2","measure"],["Insight 3","measure"],["Insight 4","measure"],["Orders","measure"],["Target","measure"]],
      words: [
        {"at":["info"],"where":"Title → Info text"},
        {"at":["items","Insight 1","title"],"where":"Insights → Insight 1: title"},
        {"at":["items","Insight 2","title"],"where":"Insights → Insight 2: title"},
        {"at":["items","Insight 3","title"],"where":"Insights → Insight 3: title"},
        {"at":["items","Insight 4","title"],"where":"Insights → Insight 4: title"},
        {"at":["items","Insight 4","note"],"where":"Insights → Insight 4: note"},
        {"at":["items","Insight 4","rule","text"],"where":"Insights → Insight 4: text"}
      ],
      set: {"info":"The four things worth knowing about the shop today. The numbers follow the filters of the dashboard.","items":{"Insight 1":{"title":"Orders against the target","icon":"target","color":"#e8503a","viz":"bar","from":"Orders","of":"Target"},"Insight 2":{"title":"Lost at the checkout","icon":"filter-x","color":"#7c5cd6"},"Insight 3":{"title":"Delivered on time","icon":"truck","color":"#22a35a"},"Insight 4":{"title":"Returns waiting","icon":"hourglass","color":"#f0a43a","note":"A return waits until the shop has checked the parcel.","rule":{"src":"t1","op":"gt","v":"0","color":"#e5484d","text":"Needs attention"}}}}
    }
  ]
};
