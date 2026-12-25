/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "AH1", name: "Amount Hills",
  codes: [
    {
      title: "Hills", image: "guide-images/hero.png",
      alt: "Hills of order values in three colors with the highest peak at 100.",
      fields: [["Amount","Order Value"],["Group","Customer Type"],["Count","SUM(Orders)"]],
      names: [],
      words: [
        {"at":["unit"],"where":"Hills → One case is called"},
        {"at":["refLines"],"where":"Hills → Marked amounts"}
      ],
      set: {"unit":"order","refLines":"50 = Free delivery\n200 = Gift"}
    }
  ]
};
