/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "JM1", name: "Journey Map",
  codes: [
    {
      title: "The map", image: "guide-images/hero.png",
      alt: "Four kinds of orders as metro lines. Orders from abroad lose 22% at the first station and 42% are delivered.",
      fields: [["Line","Delivery"],["Last step","Last Step"],["Outcome","Outcome"],["Count","SUM(Orders)"]],
      names: [["Pick-up","value of Delivery"],["Local","value of Delivery"],["National","value of Delivery"],["Abroad","value of Delivery"],["Paid","value of Last Step"],["Delivered","value of Last Step"],["Packed","value of Last Step"],["Shipped","value of Last Step"],["Customs","value of Last Step"]],
      words: [
        {"at":["firstName"],"where":"Steps → The start"},
        {"at":["endWord"],"where":"Steps → At the end"},
        {"at":["unit"],"where":"Steps → One case is called"},
        {"at":["members","Pick-up","sub"],"where":"Lines → Pick-up: small text"},
        {"at":["members","Local","sub"],"where":"Lines → Local: small text"},
        {"at":["members","National","sub"],"where":"Lines → National: small text"},
        {"at":["members","Abroad","sub"],"where":"Lines → Abroad: small text"}
      ],
      set: {"firstName":"Ordered","stations":"Paid\nPacked\nShipped\nCustoms\nDelivered","endWord":"delivered","unit":"order","members":{"Pick-up":{"sub":"no shipping"},"Local":{"sub":"1 van"},"National":{"sub":"hub and van"},"Abroad":{"sub":"hub, plane, customs"}}}
    }
  ]
};
