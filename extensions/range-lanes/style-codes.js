/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "RL1", name: "Range Lanes",
  codes: [
    {
      title: "Bands", image: "guide-images/hero.png",
      alt: "Four lanes with a dot for the median and a band for the middle half.",
      fields: [["Group","Customer Type"],["Range","PERCENTILE([Budget], 0.25), MEDIAN([Budget]), PERCENTILE([Budget], 0.75)"],["Beside it","AGG(Share under 1K)"]],
      names: [],
      words: [
        {"at":["sideTitle"],"where":"Lanes → Title of the number beside the lane"},
        {"at":["valueText"],"where":"Lanes → A number on hover"}
      ],
      set: {"sideTitle":"Under 1K","valueText":"$ {value}"}
    },
    {
      title: "Runner, for time", image: "guide-images/runner.png",
      alt: "Four channels: chat takes less than a minute, a visit 3.2 days and up to 6 days.",
      fields: [["Group","Channel"],["Range","MEDIAN([Minutes]), PERCENTILE([Minutes], 0.9)"],["Tooltip","Answered, Up To Usual, Up To Slow (see How many are at each mark)"]],
      names: [["Email","value of Channel"],["Visit","value of Channel"]],
      words: [
        {"at":["members","Email","sub"],"where":"Groups → Email: small text"},
        {"at":["members","Visit","sub"],"where":"Groups → Visit: small text"},
        {"at":["insight"],"where":"Words → The sentence"}
      ],
      set: {"format":"minutes","members":{"Email":{"sub":"one reply"},"Visit":{"sub":"needs a date"}},"insight":"{top} takes longest"}
    }
  ]
};
