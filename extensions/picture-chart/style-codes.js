/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "PC1", name: "Picture Chart",
  codes: [
    {
      title: "Coins", image: "guide-images/coins.png",
      alt: "Stacks of coins: the larger the typical order, the higher the stack.",
      fields: [["Group","Age Group"],["Value","MEDIAN(Order Value)"],["Numbers","AGG(Returned)"]],
      names: [["Returned","measure"]],
      words: [
        {"at":["line"],"where":"Picture → Text"},
        {"at":["unit"],"where":"Picture → One case is called"},
        {"at":["sub"],"where":"Words → Small line above"},
        {"at":["insight"],"where":"Words → The sentence"}
      ],
      set: {"view":"coins","coin":10,"line":"{Returned} returned","unit":"order","sub":"Typical order value (each coin = {coin})","insight":"{last} place the largest orders"}
    },
    {
      title: "100 people", image: "guide-images/people.png",
      alt: "A hundred people, colored by customer type.",
      fields: [["Group","Customer"],["Value","SUM(Orders)"]],
      names: [],
      words: [
        {"at":["unit"],"where":"Picture → One case is called"},
        {"at":["headline"],"where":"Picture → Line above"}
      ],
      set: {"unit":"order","view":"people","headline":"{topShare} members"}
    },
    {
      title: "100 dots per group", image: "guide-images/crowds.png",
      alt: "Four customer types with a hundred dots each: no budget, above it, within it.",
      fields: [["Group","Customer Type"],["Split","Basket"],["Value","SUM(Orders)"],["Numbers","MEDIAN(Budget)"]],
      names: [["No budget","value of Basket"],["Above it","value of Basket"],["Within it","value of Basket"]],
      words: [
        {"at":["unit"],"where":"Picture → One case is called"},
        {"at":["partLine"],"where":"Picture → Line above every hundred"},
        {"at":["numberWords"],"where":"Picture → Numbers on hover"},
        {"at":["insight"],"where":"Words → The sentence"}
      ],
      set: {"view":"people","shape":"dot","unit":"order","partLine":"{Within it} of 100 are within it","numberWords":"Budget = Typical budget: $ {value}","members":{"No budget":{"color":"#e5484d","sub":"They have no budget for it."},"Above it":{"color":"#f0a43a","sub":"The order costs more than the budget."},"Within it":{"color":"#22a35a","sub":"The budget covers the order."}},"insight":"{share of Within it} of the orders stay within the budget"}
    },
    {
      title: "Steps", image: "guide-images/steps.png",
      alt: "A staircase that rises with the years someone has been a customer.",
      fields: [["Group","Time as a Customer"],["Value","AGG(Repeat Share)"],["Numbers","AGG(Share of Customers)"]],
      names: [["Share of Customers","measure"]],
      words: [
        {"at":["capText"],"where":"Picture → Word under the number"},
        {"at":["line"],"where":"Picture → Text"},
        {"at":["insight"],"where":"Words → The sentence"}
      ],
      set: {"view":"steps","format":"percent","capText":"come back","line":"{Share of Customers} of customers","insight":"The longer they stay, the more they come back"}
    },
    {
      title: "Tiles", image: "guide-images/tiles.png",
      alt: "Seven reasons as tiles, each with its share and how many were returned.",
      fields: [["Group","Reason"],["Value","SUM(Orders)"],["Numbers","AGG(Returned)"]],
      names: [["Returned","measure"]],
      words: [
        {"at":["unit"],"where":"Picture → One case is called"},
        {"at":["line"],"where":"Picture → Text"},
        {"at":["insight"],"where":"Words → The sentence"}
      ],
      set: {"unit":"order","view":"tiles","line":"{Returned} returned","insight":"{top of Returned} is returned most"}
    },
    {
      title: "Two sides", image: "guide-images/sides.png",
      alt: "Orders by age, members on the left and guests on the right.",
      fields: [["Group","Age Group"],["Split","Customer"],["Value","SUM(Orders)"]],
      names: [],
      words: [
        {"at":["unit"],"where":"Picture → One case is called"},
        {"at":["insight"],"where":"Words → The sentence"}
      ],
      set: {"view":"sides","unit":"order","insight":"{pair} place {pairShare} of all orders"}
    },
    {
      title: "Divided rows", image: "guide-images/rows.png",
      alt: "Orders by time as a customer: each row is a full bar, divided into guests and members.",
      fields: [["Group","Time as a Customer"],["Split","Customer"],["Value","SUM(Orders)"]],
      names: [["Guest","value of Customer"],["Member","value of Customer"],["First month","value of Time as a Customer"]],
      words: [
        {"at":["unit"],"where":"Picture → One case is called"},
        {"at":["insight"],"where":"Words → The sentence"}
      ],
      set: {"view": "rows", "unit": "order", "framed": "First month", "members": {"Member": {"color": "#1f2a44", "place": 2}, "Guest": {"color": "#e8503a", "place": 1}}, "insight": "Guests: {first Guest} of the first month, {last Guest} after a year"}
    },
    {
      title: "One large bar", image: "guide-images/ready.png",
      alt: "2,000 open orders in one bar: ready to send and waiting for stock.",
      fields: [["Group","Open Orders"],["Split","Stock"],["Value","SUM(Orders)"]],
      names: [["Ready to send","value of Stock"],["Waiting for stock","value of Stock"]],
      words: [
        {"at":["unit"],"where":"Picture → One case is called"},
        {"at":["insight"],"where":"Words → The sentence"}
      ],
      set: {"view": "rows", "unit": "order", "members": {"Ready to send": {"color": "#1f2a44", "place": 1}, "Waiting for stock": {"color": "#f4a492", "place": 2}}, "insight": "{share of Ready to send} of them can leave today"}
    }
  ]
};
