/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "MC1", name: "Month Compare Plus",
  codes: [
    {
      title: "Daily", image: "guide-images/hero.png",
      alt: "Orders per day: this month, last month and the average of the three months before it.",
      fields: [["Date","DAY(Order Date)"],["KPI","SUM(Orders)"]],
      names: [],
      words: [],
      set: {"showTitle":true,"showSubtitle":true,"showAs":"auto","titleIcon":"trend","cmp":"3","skipLm":true,"btnCmp":true,"mode":"daily","btnMode":true,"skipToday":true,"showStats":false,"showLegend":true,"tipMonths":true,"tipStyle":"light","showLm":true,"showL3":true,"mtdColor":"#3156d3","mtdStyle":"solid","mtdWidth":3,"lmColor":"#a23b72","lmStyle":"solid","lmWidth":2,"l3Color":"#e0a02f","l3Style":"dashed","l3Width":2,"lineSmooth":true,"mtdArea":true,"markers":"last","labelLast":true,"gridlines":true,"showYAxis":true,"yStart":"auto","upColor":"#14804a","downColor":"#c8372d","fontFamily":"lato","titleSize":15,"bigSize":28,"bigWeight":"300","axisSize":11,"legendSize":11,"background":"transparent"}
    },
    {
      title: "Running total", image: "guide-images/running-total.png",
      alt: "Running totals of this month, last month and the average.",
      fields: [["Date","DAY(Order Date)"],["KPI","SUM(Orders)"]],
      names: [],
      words: [],
      set: {"showTitle":true,"showSubtitle":true,"showAs":"auto","titleIcon":"trend","cmp":"3","skipLm":true,"btnCmp":true,"mode":"cum","btnMode":true,"skipToday":true,"showStats":false,"showLegend":true,"tipMonths":true,"tipStyle":"light","showLm":true,"showL3":true,"mtdColor":"#3156d3","mtdStyle":"solid","mtdWidth":3,"lmColor":"#a23b72","lmStyle":"solid","lmWidth":2,"l3Color":"#e0a02f","l3Style":"dashed","l3Width":2,"lineSmooth":true,"mtdArea":true,"markers":"last","labelLast":true,"gridlines":true,"showYAxis":true,"yStart":"auto","upColor":"#14804a","downColor":"#c8372d","fontFamily":"lato","titleSize":15,"bigSize":28,"bigWeight":"300","axisSize":11,"legendSize":11,"background":"transparent"}
    }
  ]
};
