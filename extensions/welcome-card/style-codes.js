/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data. */
window.STYLE_CODES = {
  prefix: "WC1", name: "Welcome Card",
  codes: [
    {
      title: "Bar, the refresh in color", image: "guide-images/hero.png",
      alt: "Two cards: a green refresh of today, and the same card in amber, refreshed 2 days ago.",
      fields: [["Name","FULLNAME()"],["Data until","STR(MAX([Order Date]))"],["Last refresh","STR(MAX([refreshed_at]))"]],
      names: [],
      words: [
        {"at":["hello"],"where":"Card → Greeting"},
        {"at":["untilText"],"where":"Card → Data until: Label"},
        {"at":["refreshText"],"where":"Card → Last refresh: Label"},
        {"at":["due"],"where":"Card → Late after"}
      ],
      set: {"hello":"Welcome","untilText":"Data until","refreshText":"Last refresh","due":"08:00","box":true,"ring":true,"colors":true}
    }
  ]
};
