/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "EC1", name: "Expiry Countdown",
  codes: [
    {
      title: "Gauge and dots", image: "guide-images/hero.png",
      alt: "Returns waiting for a check: dots in six lanes from green to red, with a red flag after day 5.",
      fields: [["Days waited","Days waited"],["Cases","CNTD(Return ID)"]],
      names: [],
      words: [
        {"at":["caseName"],"where":"Days → One case is called"},
        {"at":["lineTitle"],"where":"Chart → Title above it"}
      ],
      set: {"caseName":"return","lineTitle":"How long the returns have been waiting"}
    },
    {
      title: "The line alone", image: "guide-images/line.png",
      alt: "Only the line, with the average at 1.9 days and the longest wait at 4 days.",
      fields: [["Days waited","Days waited"],["Cases","CNTD(Return ID)"]],
      names: [],
      words: [
        {"at":["caseName"],"where":"Days → One case is called"},
        {"at":["lineTitle"],"where":"Chart → Title above it"}
      ],
      set: {"caseName":"return","lineTitle":"How long the returns have been waiting","show":"line"}
    },
    {
      title: "The dots alone", image: "guide-images/late.png",
      alt: "Three cases behind the flag, in the zone Past expiry.",
      fields: [["Days waited","Days waited"],["Cases","CNTD(Return ID)"]],
      names: [],
      words: [
        {"at":["caseName"],"where":"Days → One case is called"},
        {"at":["lineTitle"],"where":"Chart → Title above it"}
      ],
      set: {"caseName":"return","lineTitle":"How long the returns have been waiting","show":"lanes"}
    }
  ]
};
