/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "HG1", name: "Heat Grid",
  codes: [
    {
      title: "A week by hour", image: "guide-images/hero.png",
      alt: "Orders by weekday and hour, darkest in the evening, with a curve on top and the share of each day.",
      fields: [["Rows","WEEKDAY(Order Date)"],["Columns","HOUR(Order Date)"],["Value","SUM(Orders)"],["Average per","CNTD(Order Day)"]],
      names: [],
      words: [
        {"at":["unit"],"where":"Grid → One case is called"},
        {"at":["topText"],"where":"Grid → Its title"}
      ],
      set: {"unit":"order","topText":"Orders by hour"}
    },
    {
      title: "Products by month, with numbers", image: "guide-images/products.png",
      alt: "Four regions by five products with the numbers in the cells.",
      fields: [["Rows","Region"],["Columns","Product"],["Value","SUM(Orders)"]],
      names: [],
      words: [
        {"at":["unit"],"where":"Grid → One case is called"},
        {"at":["sideText"],"where":"Grid → Their title"}
      ],
      set: {"unit":"order","showValues":true,"topText":"","tagText":"","showTop":false,"sideText":"Share"}
    }
  ]
};
