/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "BC1", name: "Bubble Chain",
  codes: [
    {
      title: "The chain", image: "guide-images/hero.png",
      alt: "31.4K visitors, 11.2K carts and 8.1K orders as bubbles, with 36 and 72 percent on the arrows and three facts below.",
      fields: [["Steps","SUM(Visitors), SUM(Carts), SUM(Orders)"],["Facts","AGG(Typical Days), AGG(Coupon), ATTR(Top Product)"]],
      names: [["Visitors","measure"],["Carts","measure"],["Orders","measure"],["Typical Days","measure"],["Coupon","measure"],["Top Product","measure"]],
      words: [
        {"at":["unit"],"where":"Bubbles → One case is called"},
        {"at":["members","Visitors","sub"],"where":"Bubbles → Visitors: small text"},
        {"at":["members","Carts","sub"],"where":"Bubbles → Carts: small text"},
        {"at":["members","Carts","link"],"where":"Bubbles → Carts: text on the link"},
        {"at":["members","Orders","sub"],"where":"Bubbles → Orders: small text"},
        {"at":["members","Orders","link"],"where":"Bubbles → Orders: text on the link"},
        {"at":["members","Typical Days","name"],"where":"Bubbles → Typical Days: name on the chart"},
        {"at":["members","Coupon","name"],"where":"Bubbles → Coupon: name on the chart"},
        {"at":["members","Top Product","name"],"where":"Bubbles → Top Product: name on the chart"}
      ],
      set: {"unit":"visitor","members":{"Visitors":{"sub":"opened the shop"},"Carts":{"sub":"put something in","link":"{share} fill a cart"},"Orders":{"sub":"paid","link":"{share} pay"},"Typical Days":{"name":"until they order"},"Coupon":{"name":"use a coupon"},"Top Product":{"name":"most ordered"}}}
    }
  ]
};
