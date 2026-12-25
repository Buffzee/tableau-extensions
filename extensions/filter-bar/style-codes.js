/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "FB1", name: "Filter Bar",
  codes: [
    {
      title: "The bar", image: "guide-images/hero.png",
      alt: "A bar with the filters of a shop dashboard. The four that are in use stand out in color.",
      fields: [],
      names: [["Order Date","field"],["Channel","field"],["City","field"],["Order Status","field"],["Payment","field"],["Order Value","field"],["Age Group","field"],["Customer Type","field"],["Days Waiting","field"],["Season","field"],["Gift","field"]],
      words: [],
      set: {"items":[{"field":"Order Date","kind":"dates"},{"field":"Channel","kind":"list"},{"field":"City","kind":"list"},{"field":"Order Status","kind":"list"},{"field":"Payment","kind":"list"},{"field":"Order Value","kind":"numbers"},{"field":"Age Group","kind":"list"},{"field":"Customer Type","kind":"list"},{"field":"Days Waiting","kind":"numbers"},{"field":"Season","kind":"list"},{"field":"Gift","kind":"list"}]}
    }
  ]
};
