/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
window.STYLE_CODES = {
  prefix: "SC1", name: "Status Cards",
  codes: [
    {
      title: "Status cards", image: "guide-images/hero.png",
      alt: "Returns of a shop: a panel with those waiting, cards for accepted and refused returns, and a summary with a ring.",
      fields: [["Status","Return Status"],["Cases","CNTD(Return ID)"],["Numbers","MIN(Average days), MIN(Shop days), MIN(Brand days)"]],
      names: [["Average days","measure"],["Shop days","measure"],["Brand days","measure"],["1. Waiting for a decision","value of Return Status"],["2. Accepted","value of Return Status"],["3. Refused by the shop","value of Return Status"],["4. Refused by the brand","value of Return Status"],["5. Expired","value of Return Status"],["6. To be checked","value of Return Status"]],
      words: [
        {"at":["cards",0,"title"],"where":"Cards → card 1: title"},
        {"at":["cards",0,"label"],"where":"Cards → card 1: name on the chart"},
        {"at":["cards",0,"sub"],"where":"Cards → card 1: small text"},
        {"at":["cards",0,"boxesTitle"],"where":"Cards → card 1: title of the boxes"},
        {"at":["cards",0,"boxes"],"where":"Cards → card 1: boxes"},
        {"at":["cards",0,"note"],"where":"Cards → card 1: note"},
        {"at":["cards",1,"title"],"where":"Cards → card 2: title"},
        {"at":["cards",1,"votes"],"where":"Cards → card 2: lines with a mark"},
        {"at":["cards",1,"shareText"],"where":"Cards → card 2: text of the share"},
        {"at":["cards",2,"title"],"where":"Cards → card 3: title"},
        {"at":["cards",2,"votes"],"where":"Cards → card 3: lines with a mark"},
        {"at":["cards",2,"shareText"],"where":"Cards → card 3: text of the share"},
        {"at":["cards",3,"title"],"where":"Cards → card 4: title"},
        {"at":["cards",3,"votes"],"where":"Cards → card 4: lines with a mark"},
        {"at":["cards",3,"shareText"],"where":"Cards → card 4: text of the share"},
        {"at":["cards",4,"title"],"where":"Cards → card 5: title"},
        {"at":["cards",4,"votes"],"where":"Cards → card 5: lines with a mark"},
        {"at":["cards",5,"title"],"where":"Cards → card 6: title"},
        {"at":["cards",5,"stats",0,"label"],"where":"Cards → card 6: name on the chart"},
        {"at":["cards",5,"stats",0,"sub"],"where":"Cards → card 6: small text"},
        {"at":["cards",5,"stats",1,"label"],"where":"Cards → card 6: name on the chart"},
        {"at":["cards",5,"stats",1,"sub"],"where":"Cards → card 6: small text"}
      ],
      set: {"base":["1. Waiting for a decision","2. Accepted","3. Refused by the shop","4. Refused by the brand","5. Expired","6. To be checked"],"cards":[{"id":"a","type":"panel","title":"Waiting","members":["1. Waiting for a decision"],"label":"Waiting in total","sub":"for a decision","boxesTitle":"Who still has to answer","boxes":"Both\nThe shop only\nThe brand only","note":"split not available yet","color":"#f0a43a"},{"id":"b","type":"number","title":"Accepted","members":["2. Accepted"],"votes":"+ Shop accepted\n+ Brand accepted","share":true,"shareText":"share of all returns"},{"id":"c","type":"number","title":"Refused by the shop","members":["3. Refused by the shop"],"votes":"x Shop refused\n? Brand not asked","share":true,"shareText":"share of all returns"},{"id":"d","type":"number","title":"Refused by the brand","members":["4. Refused by the brand"],"votes":"x Brand refused\n? Shop not known","share":true,"shareText":"share of all returns","color":"#a32a35"},{"id":"e","type":"number","title":"Refused by both","none":true,"votes":"? Shop not known\n? Brand not known"},{"id":"f","type":"ring","title":"At a glance","members":["2. Accepted","3. Refused by the shop","4. Refused by the brand"],"ringText":"decided","caption":"{part} of {base} returns","stats":[{"label":"accepted","sub":"of those decided","members":["2. Accepted"],"of":["2. Accepted","3. Refused by the shop","4. Refused by the brand"],"color":"#1c9150"},{"kind":"measure","measure":"Average days","unit":"days","label":"until a decision","sub":"Shop {Shop days}, brand {Brand days}"}]}]}
    },
    {
      title: "A card per group", image: "guide-images/services.png",
      alt: "Four services, each with its customers, orders, a ring with its share and a bar for card and cash.",
      fields: [["Status","Service"],["Cases","CNTD(Customer)"],["Numbers","SUM(Orders), SUM(Paid by card), SUM(Paid in cash), MIN(All customers)"]],
      names: [["Orders","measure"],["Paid by card","measure"],["Paid in cash","measure"],["All customers","measure"],["Service 1","value of Service"],["Service 2","value of Service"],["Service 3","value of Service"],["Pickup point","value of Service"]],
      words: [
        {"at":["cards",0,"sub"],"where":"Cards → card 1: small text"},
        {"at":["cards",0,"shareText"],"where":"Cards → card 1: text of the share"},
        {"at":["cards",0,"split",0,"label"],"where":"Cards → card 1, split 1: name on the chart"},
        {"at":["cards",0,"split",1,"label"],"where":"Cards → card 1, split 2: name on the chart"},
        {"at":["cards",1,"sub"],"where":"Cards → card 2: small text"},
        {"at":["cards",1,"shareText"],"where":"Cards → card 2: text of the share"},
        {"at":["cards",1,"split",0,"label"],"where":"Cards → card 2, split 1: name on the chart"},
        {"at":["cards",1,"split",1,"label"],"where":"Cards → card 2, split 2: name on the chart"},
        {"at":["cards",2,"sub"],"where":"Cards → card 3: small text"},
        {"at":["cards",2,"shareText"],"where":"Cards → card 3: text of the share"},
        {"at":["cards",2,"split",0,"label"],"where":"Cards → card 3, split 1: name on the chart"},
        {"at":["cards",2,"split",1,"label"],"where":"Cards → card 3, split 2: name on the chart"},
        {"at":["cards",3,"sub"],"where":"Cards → card 4: small text"},
        {"at":["cards",3,"shareText"],"where":"Cards → card 4: text of the share"},
        {"at":["cards",3,"split",0,"label"],"where":"Cards → card 4, split 1: name on the chart"},
        {"at":["cards",3,"split",1,"label"],"where":"Cards → card 4, split 2: name on the chart"}
      ],
      set: {"edge":false,"mark":true,"inkNumbers":true,"names":{"Service 1":{"color":"#1f2a44"},"Service 2":{"color":"#7c8db5"},"Service 3":{"color":"#e8503a"},"Pickup point":{"color":"#9aa2b3"}},"cards":[{"id":"s0","type":"number","members":["Service 1"],"sub":"customers\n{Orders} orders","share":true,"shareAs":"ring","shareOf":"All customers","shareText":"of customers","split":[{"measure":"Paid by card","label":"Card"},{"measure":"Paid in cash","label":"Cash"}]},{"id":"s1","type":"number","members":["Service 2"],"sub":"customers\n{Orders} orders","share":true,"shareAs":"ring","shareOf":"All customers","shareText":"of customers","split":[{"measure":"Paid by card","label":"Card"},{"measure":"Paid in cash","label":"Cash"}]},{"id":"s2","type":"number","members":["Service 3"],"sub":"customers\n{Orders} orders","share":true,"shareAs":"ring","shareOf":"All customers","shareText":"of customers","split":[{"measure":"Paid by card","label":"Card"},{"measure":"Paid in cash","label":"Cash"}]},{"id":"s3","type":"number","members":["Pickup point"],"sub":"customers\n{Orders} orders","share":true,"shareAs":"ring","shareOf":"All customers","shareText":"of customers","split":[{"measure":"Paid by card","label":"Card"},{"measure":"Paid in cash","label":"Cash"}]}]}
    },
    {
      title: "A list of the rest", image: "guide-images/list.png",
      alt: "A list of three statuses and the green note: every return has a status.",
      fields: [["Status","Return Status"],["Cases","CNTD(Return ID)"],["Numbers","MIN(Average days), MIN(Shop days), MIN(Brand days)"]],
      names: [["0. Not sent back","value of Return Status"],["1. Waiting for a decision","value of Return Status"],["2. Accepted","value of Return Status"],["3. Refused by the shop","value of Return Status"],["4. Refused by the brand","value of Return Status"],["5. Expired","value of Return Status"],["6. To be checked","value of Return Status"]],
      words: [
        {"at":["cards",0,"title"],"where":"Cards → card 1: title"},
        {"at":["cards",0,"rows"],"where":"Cards → card 1: rows"},
        {"at":["cards",0,"checkText"],"where":"Cards → card 1: text when it adds up"}
      ],
      set: {"base":["1. Waiting for a decision","2. Accepted","3. Refused by the shop","4. Refused by the brand","5. Expired","6. To be checked"],"cards":[{"id":"l","type":"list","title":"Everything else","rows":"0. Not sent back = asked for a return, kept the item\n5. Expired = no decision in time\n6. To be checked = accepted after the expiry","check":true,"checkText":"every return has a status"}]}
    }
  ]
};
