/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "GR1", name: "Gauge Row",
  codes: [
    {
      title: "Three zones, up to a hundred times", image: "guide-images/hero.png",
      alt: "Four gauges with green, amber and red zones: 12, 18.2, 8.3 and 0.8 times.",
      fields: [["Group","Customer Type"],["Value","MEDIAN(Order ÷ Budget)"],["Numbers","AGG(Share 20 times), SUM(No Budget)"]],
      names: [["Share 20 times","measure"],["No Budget","measure"],["Budget","measure"]],
      words: [
        {"at":["okName"],"where":"Gauges → First zone: its name"},
        {"at":["watchName"],"where":"Gauges → Second zone: its name"},
        {"at":["highName"],"where":"Gauges → Last zone: its name"},
        {"at":["line"],"where":"Gauges → Under every gauge"},
        {"at":["foot"],"where":"Gauges → At the bottom"}
      ],
      set: {"okName":"within budget","watchName":"up to 10 times","highName":"more than 10 times","line":"{1 in Share 20 times} ask 20×+","foot":"{sum No Budget} orders have no budget to compare with, so they are not counted."}
    },
    {
      title: "One gauge, 0 to 100%", image: "guide-images/one.png",
      alt: "One gauge at 72.4 percent with red, amber and green zones.",
      fields: [["Value","AVG(Score)"]],
      names: [],
      words: [
        {"at":["unit"],"where":"Gauges → After the number"},
        {"at":["okName"],"where":"Gauges → First zone: its name"},
        {"at":["watchName"],"where":"Gauges → Second zone: its name"},
        {"at":["highName"],"where":"Gauges → Last zone: its name"}
      ],
      set: {"from":0,"to":100,"scale":"even","cut1":50,"cut2":75,"unit":"%","okColor":"#e5484d","okName":"low","watchName":"fair","highColor":"#22a35a","highName":"good","insight":""}
    }
  ]
};
