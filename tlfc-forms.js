/* TLFC online forms (Club Resources page)
   Turns the league's PDF forms into forms clubs fill out right on the website.
   - Loaded by tlfc.js on the Resources page.
   - Each resource card that points to one of the PDFs below opens its form in a panel ("Fill out online");
     the PDF stays available as "Download PDF".
   - Submissions go to the private "TLFC Form Responses" Google Sheet (CONFIG.endpoint), which saves the
     answers, stores any attached files and emails the league office.
   To change a form: edit FORMS below (labels, options, required). New columns appear in the sheet automatically. */
(function () {
  if (window.__tlfcForms) return; window.__tlfcForms = true;

  var CONFIG = {
    endpoint: "https://script.google.com/macros/s/AKfycbz8R200tG0EJ4nQgY9rtViSoBLCE3BsugUktMyv_lh6qCIC_GDelXWoivIQne2P2FxK9A/exec",   // Web app URL of the TLFC Form Responses script
    sheetId: "1yIRp-XbW9ZEVOO2djinmr0VymjElVGijoVpXkxWByfI",   // public results sheet (club names for the team picker)
    maxFileMB: 10
  };

  /* ---------------- field helpers ---------------- */
  var YN = ["Yes", "No"], YNP = ["Yes", "No", "TLFC team to provide"];
  var STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
  function f(type, label, o) { o = o || {}; o.type = type; o.label = label; return o; }
  function req(o) { o.req = true; return o; }
  function addr(prefix, required) {
    var p = prefix ? prefix + " " : "", L = function (t) { return prefix ? p + t.toLowerCase() : t; };
    return [
      f("text", L("Street address"), { req: required, wide: true, auto: "street-address" }),
      f("text", L("City"), { req: required, auto: "address-level2" }),
      f("select", L("State"), { req: required, options: STATES, small: true, auto: "address-level1" }),
      f("text", prefix ? p + "ZIP code" : "ZIP code", { req: required, small: true, auto: "postal-code", pattern: "[0-9]{5}(-[0-9]{4})?" })
    ];
  }
  function person(prefix, required, withTitle) {
    var p = prefix ? prefix + " " : "", a = [f("text", p + "Name", { req: required, auto: prefix ? "" : "name" })];
    if (withTitle) a.push(f("text", p + "Title / role", { req: required, placeholder: "e.g. Owner, General Manager" }));
    a.push(f("email", p + "Email", { req: required, auto: prefix ? "" : "email" }));
    a.push(f("tel", p + "Phone", { req: required, auto: prefix ? "" : "tel" }));
    return a;
  }
  var CONFIRM = f("confirm", "I confirm the information in this form is accurate and I'm authorized to submit it for my club.", { req: true });
  var COMMS = ["Billing / financial", "Registration / roster", "Scheduling", "Social media", "Streaming", "Press releases"];
  function contact(n, required) {
    return { title: "Contact #" + n + (required ? "" : " (optional)"), optional: !required, fields: [
      f("text", "Contact #" + n + " name", { req: required }),
      f("text", "Contact #" + n + " title", { req: required, placeholder: "e.g. Owner, Coach, General Manager" }),
      f("email", "Contact #" + n + " email", { req: required }),
      f("tel", "Contact #" + n + " phone", { req: required }),
      f("checks", "Contact #" + n + " receives emails about", { req: required, options: COMMS, wide: true })
    ] };
  }
  var MONEY = function (a) { return a; };

  /* ---------------- the forms ---------------- */
  var FORMS = {
    "venue": {
      title: "Home Venue Application", pdf: "1f5DwXqcUbafkHNCU9qB-_PCa1bd58ulI",
      intro: "The League for Clubs must approve every home venue before regular or post-season matches are scheduled. Complete one application per venue, and add photos or links so the league can evaluate it.",
      sections: [
        { title: "Club and venue", fields: [
          req(f("team", "TLFC team name")),
          req(f("radio", "Application type", { options: ["Primary venue", "Secondary venue", "Other"] })),
          req(f("text", "Venue / field / stadium name", { wide: true }))
        ].concat(addr("Venue", true), [req(f("text", "Lead contact at the venue", { wide: true }))]) },
        { title: "Venue specifications", fields: [
          req(f("radio", "Playing surface", { options: ["Grass", "Artificial turf"] })),
          req(f("radio", "Football / lacrosse markings", { options: ["Yes", "No", "Both"] })),
          req(f("number", "Field length (yards)", { small: true, min: 50, max: 150 })),
          req(f("number", "Field width (yards)", { small: true, min: 30, max: 100 })),
          req(f("radio", "Permanent home dressing room", { options: YN })),
          req(f("radio", "Permanent away dressing room", { options: YN })),
          req(f("radio", "Permanent referees' dressing room", { options: YN })),
          req(f("textarea", "Dressing room plan", { help: "If dressing rooms aren't permanent structures on site, describe how your home matches will meet TLFC minimum standards. Put N/A if the venue has permanent dressing rooms.", wide: true }))
        ] },
        { title: "Seating", fields: [
          req(f("number", "Fixed permanent seats", { small: true, min: 0 })),
          f("number", "Additional temporary seats (if any)", { small: true, min: 0 }),
          f("text", "Suites / VIP seating", { placeholder: "Planned? How many?" }),
          req(f("number", "Projected TLFC capacity", { small: true, min: 0 }))
        ] },
        { title: "Amenities", fields: [
          req(f("radio", "Controlled spectator entry and exit points", { options: YNP })),
          req(f("radio", "Stadium lighting (for night matches)", { options: YNP })),
          req(f("radio", "American flag present and visible", { options: YN })),
          req(f("radio", "Electronic scoreboard", { options: YNP })),
          req(f("radio", "Video board", { options: YNP })),
          req(f("radio", "PA / music sound system", { options: YNP })),
          req(f("radio", "On-site parking for attendees (to capacity)", { options: YN })),
          req(f("radio", "On-site parking near dressing rooms", { options: YN })),
          req(f("radio", "Ticket box office / booth at main entry", { options: YNP })),
          req(f("radio", "On-site concessions", { options: ["Yes", "No", "TLFC team to provide (temporary or food truck)"] })),
          req(f("radio", "Wi-Fi for live streaming, media and match reporting", { options: YNP })),
          req(f("radio", "Power near midfield for live streaming", { options: YNP }))
        ] },
        { title: "Photos and comments", fields: [
          f("file", "Venue photos", { accept: "image/*,.pdf", multiple: true, help: "Strongly encouraged. Field, seating, dressing rooms, parking. Up to 6 files, 10 MB each.", wide: true }),
          f("textarea", "Links (website, maps, videos)", { wide: true, rows: 2 }),
          f("textarea", "Additional comments about the venue", { wide: true })
        ] },
        { title: "Submitted by", fields: person("", true, true).concat([CONFIRM]) }
      ]
    },

    "game-change": {
      title: "Game Change Request", pdf: "1wKGETzvAjX9rqJ9ldYlaPbnbwIDi-oo0",
      intro: "Use this form to change a home game on the TLFC schedule. Check the game's current details on the schedule first.",
      sections: [
        { title: "Staff member submitting", fields: person("", true, false) },
        { title: "Home team", fields: [req(f("team", "Home team")), req(f("text", "Home team admin")), req(f("email", "Home team admin email"))] },
        { title: "Visiting team", fields: [req(f("team", "Visiting team")), req(f("text", "Visiting team admin")), req(f("email", "Visiting team admin email"))] },
        { title: "Original game (as listed on the schedule)", fields: [
          req(f("date", "Original date")), req(f("time", "Original kickoff")), req(f("text", "Original venue", { wide: true }))
        ] },
        { title: "Change", note: "If something isn't changing, enter the original value.", fields: [
          req(f("date", "New date")), req(f("time", "New kickoff")), req(f("text", "New venue", { wide: true })),
          f("radio", "Apply the new venue to the rest of your home games?", { options: YN }),
          f("textarea", "Reason for the change", { wide: true, rows: 3 })
        ] }
      ]
    },

    "sanction": {
      title: "Non-League Game Sanction Request", pdf: "1jSOf-4dWXu1xSUjdW1wIjqOz7hfQhqiQ",
      intro: "Requests must reach the TLFC Commissioner at least one week before the game.",
      sections: [
        { title: "Game", fields: [
          req(f("team", "TLFC team name")),
          req(f("date", "Date of game", { minDays: 7 })),
          req(f("time", "Kickoff")),
          req(f("text", "Home team")),
          req(f("text", "Visiting team")),
          req(f("text", "Venue", { wide: true }))
        ].concat(addr("Venue", true), [f("textarea", "Description and purpose of the game", { wide: true })]) },
        { title: "Club administrator", fields: [
          req(f("text", "Administrator name", { auto: "name" })),
          req(f("text", "Position in the organization")),
          req(f("tel", "Phone", { auto: "tel" })),
          req(f("email", "Email", { auto: "email" }))
        ].concat(addr("Mailing", true), [CONFIRM]) }
      ]
    },

    "appeal": {
      title: "Appeals Form", pdf: "1tmHVY13lRkhwlnVSmImrjWH1_XQ8RbHH",
      intro: "Appeal a league decision. Give as much detail as you can and attach anything that supports your appeal.",
      sections: [
        { title: "Appeal", fields: [
          req(f("date", "Date of appeal", { today: true })),
          req(f("team", "Team submitting the appeal")),
          req(f("select", "Appeal type", { options: ["Game change (time, date, venue)", "Minimum standards violation", "Discipline (card or suspension)", "Other"] })),
          f("date", "Date of the game or incident"),
          f("text", "Opponent / game (if applicable)"),
          req(f("textarea", "What are you appealing, and why?", { wide: true, rows: 6 })),
          f("file", "Supporting documents", { multiple: true, accept: "image/*,.pdf,.doc,.docx", help: "Optional. Up to 6 files, 10 MB each.", wide: true })
        ] },
        { title: "Your details", fields: person("", true, false).concat([CONFIRM]) }
      ]
    },

    "coi": {
      title: "Certificate of Insurance", pdf: "1fGDcpiEjjy-ussAY6s7MyNvdfw7vgf7r",
      intro: "Complete every field and don't use abbreviations. Previously approved certificates are void; this form applies to the 2026 summer season with paid player registrations.",
      sections: [
        { title: "Venue", fields: [req(f("text", "Facility name", { wide: true }))].concat(addr("Facility", true),
          [req(f("text", "Facility primary contact")), req(f("text", "Facility contact title / role")), req(f("tel", "Facility contact phone")), req(f("email", "Facility contact email"))]) },
        { title: "Venue owner", fields: [req(f("text", "Facility owner name", { wide: true }))].concat(addr("Owner", true),
          [req(f("tel", "Owner phone")), req(f("email", "Owner email"))]) },
        { title: "Your club", fields: [req(f("team", "TLFC team name"))].concat(addr("Club", true),
          [req(f("text", "Club primary contact", { auto: "name" })), req(f("text", "Club contact title / role")), req(f("tel", "Club contact phone", { auto: "tel" })), req(f("email", "Club contact email", { auto: "email" }))]) },
        { title: "Additional insured", fields: [f("textarea", "Additional insured information (if needed)", { wide: true }), CONFIRM] }
      ]
    },

    "contacts": {
      title: "Club Contact Form", pdf: "1SIRr8cXGwhMikYZkr3CKlYI1xsTftiFt",
      intro: "Tell us who at your club should hear from the league about what, so league matters reach the right person.",
      sections: [
        { title: "Club", fields: [req(f("team", "Club"))].concat(
          [req(f("text", "Mailing address (no PO boxes)", { wide: true, auto: "street-address" })), f("text", "Address line 2", { wide: true })],
          addr("", true).slice(1)) },
        contact(1, true), contact(2, false), contact(3, false), contact(4, false), contact(5, false)
      ]
    },

    "join": {
      title: "Interested in Joining The League for Clubs", pdf: "1cdthptfO8xbJulMMFyAomLQ3EWeSWQ8R",
      intro: "Tell us about yourself and your club and the league office will be in touch.",
      sections: [
        { title: "About you", fields: person("", true, false) },
        { title: "Your club", fields: [
          req(f("radio", "Do you have an existing club?", { options: YN })),
          req(f("text", "Official club name", { wide: true })),
          f("number", "Year club established", { small: true, min: 1850, max: 2100, show: ["Do you have an existing club?", "Yes"], req: true }),
          f("text", "Current league", { show: ["Do you have an existing club?", "Yes"], req: true }),
          req(f("select", "State", { options: STATES, small: true })),
          req(f("text", "City / metro area")),
          f("url", "Club website"),
          f("text", "Social media (Instagram, Facebook, X…)"),
          req(f("textarea", "Why are you interested in joining The League for Clubs?", { wide: true, rows: 5 }))
        ] }
      ]
    },

    "season-survey": {
      title: "Season Survey", pdf: "1vmXu1ZisXP1DdTpYcEPUxDLMUMerdZDq",
      intro: "Help shape the next season. Answers go to the league office only.",
      sections: [
        { title: "Your club", fields: [req(f("team", "Club name")), req(f("text", "Conference"))] },
        { title: "Aspirations", fields: [
          f("rank", "Rank your club's aspirations (1 = highest priority)", { options: ["Win the league", "Play more matches", "Expand the club's footprint", "Generate more revenue", "Community impact", "Go pro"], wide: true }),
          f("textarea", "Anything to add about your priorities?", { wide: true, rows: 3 })
        ] },
        { title: "Budget and finances", fields: [
          f("radio", "Annual budget for your TLFC team", { options: ["Under $25k", "$25k–50k", "$50k–75k", "$75k–100k", "$100k+"] }),
          f("radio", "Is your club profitable?", { options: ["Yes, we're profitable", "We break even or are close", "We lose money"] }),
          f("radio", "Type of organization", { options: ["For-profit (LLC, C-Corp, Inc.)", "Non-profit (501c3)", "Other"] }),
          f("radio", "Head coach / manager pay per season", { options: ["$0", "Under $1,000", "$1,000–2,000", "$2,000–5,000", "$5,000–7,500", "$7,500+"] }),
          f("radio", "Travel spend per season", { options: ["Under $1,000", "$1,000–2,000", "$2,000–5,000", "$5,000–7,500", "$7,500–10k", "$10k–15k", "$15k–20k", "$20k+"] }),
          f("radio", "Do you save money for a potential playoff run?", { options: YN })
        ] },
        { title: "Facilities", fields: [
          f("radio", "Do you own your training facility?", { options: YN }),
          f("radio", "Training facility cost (per session)", { options: ["$0", "Under $100", "$100–250", "$250–500", "$500+"] }),
          f("radio", "Do you own your game-day facility / stadium?", { options: YN }),
          f("radio", "Game-day facility cost (per game)", { options: ["$0", "Under $1,000", "$1,000–2,000", "$2,000–3,000", "$3,000–4,000", "$4,000+"] })
        ] },
        { title: "Sponsorship (revenue earned, not asking price)", fields: [
          f("select", "Front-of-jersey sponsorship", { options: ["No front-of-jersey sponsor", "Under $1,000", "$1,000–2,500", "$2,500–5,000", "$5,000–10k", "$10k–15k", "$15k–20k", "$20k–30k", "$30k–50k", "$50k+"] }),
          f("select", "Back-of-jersey sponsorship", { options: ["No back-of-jersey sponsor", "Under $1,000", "$1,000–2,500", "$2,500–5,000", "$5,000–10k", "$10k–15k", "$15k–20k", "$20k–30k", "$30k–50k", "$50k+"] }),
          f("select", "Sleeve sponsorship", { options: ["No sleeve sponsor", "Under $1,000", "$1,000–2,500", "$2,500–5,000", "$5,000–10k", "$10k–15k", "$15k–20k", "$20k–30k", "$30k–50k", "$50k+"] }),
          f("radio", "Do you need help selling sponsorships?", { options: YN }),
          f("radio", "How many years do you reuse the same jerseys?", { options: ["1 year", "2 years", "3 years", "3+ years"] })
        ] },
        { title: "Matchday", fields: [
          f("select", "Average attendance (be honest!)", { options: ["Don't know", "Under 250", "250–500", "500–750", "750–1,000", "1,000–1,500", "1,500–2,000", "2,000–3,000", "3,000–4,000", "4,000–5,000", "5,000+"] }),
          f("radio", "Adult ticket price", { options: ["Free", "Under $5", "$6–10", "$10+"] }),
          f("radio", "Kids ticket price", { options: ["Free", "Under $5", "$6–10", "$10+"] }),
          f("radio", "Adult season ticket", { options: ["Don't sell them", "Under $20", "$21–30", "$31–40", "$41–50", "$51–60", "$61+"] }),
          f("radio", "Kids season ticket", { options: ["Don't sell them", "Under $20", "$21–30", "$31–40", "$41–50", "$51–60", "$61+"] }),
          f("checks", "Concessions you offer", { options: ["Food at venue concessions", "Food trucks", "Beer at venue concessions", "We bring in a beer vendor"], wide: true })
        ] },
        { title: "The league", fields: [
          f("checks", "What do you wish TLfC could offer your club?", { options: ["A spring season", "A fall season", "Help growing our fanbase", "Help generating revenue", "Help raising our standards (stadium, marketing, streaming)", "Help developing players", "Other"], wide: true }),
          f("textarea", "Tell us more about the above", { wide: true, rows: 3 }),
          req(f("scale", "How likely are you to take part in a TLfC fall competition?", { low: "Not at all", high: "Very likely" })),
          req(f("radio", "Is your club qualifying for the 2027 US Open Cup?", { options: YN })),
          f("checks", "Did you buy from TLfC sponsors this year?", { options: ["Capelli Sport", "Passage (event ticketing)", "Select (beyond the game balls provided)", "Global Scarves"], wide: true }),
          req(f("scale", "How likely are you to recommend TLfC to another club?", { low: "Unlikely", high: "Very likely" })),
          req(f("scale", "Your experience with Praxis (registration / rosters)", { low: "Very poor", high: "Great" })),
          req(f("scale", "Your experience with DT Sports TV (streaming)", { low: "Very poor", high: "Great" })),
          req(f("scale", "Level / professionalism of referees in your conference", { low: "Very poor", high: "Great" })),
          f("radio", "Do you play in other leagues (UPSL, USL2, state league…)?", { options: YN }),
          f("radio", "How does TLfC compare with other national amateur leagues?", { options: ["Better", "Equal", "Worse"] }),
          f("textarea", "Why?", { wide: true, rows: 3 })
        ] },
        { title: "Women's and youth teams", fields: [
          f("radio", "Do you have a women's team?", { options: YN }),
          f("radio", "Women's team league", { options: ["WPSL", "USLW", "UPSL", "Other"], show: ["Do you have a women's team?", "Yes"] }),
          f("radio", "Interested in starting a women's team?", { options: YN, show: ["Do you have a women's team?", "No"] }),
          f("radio", "Do you have youth teams?", { options: YN }),
          f("checks", "Youth leagues", { options: ["MLS Next", "MLS Next 2", "ECNL", "ECNL RL", "Girls Academy", "GA Aspire", "NAL", "DPL", "National League", "Other (regional, state…)"], wide: true, show: ["Do you have youth teams?", "Yes"] }),
          f("radio", "Should TLFC have a youth / academy division?", { options: YN, show: ["Do you have youth teams?", "Yes"] })
        ] },
        { title: "Looking ahead", fields: [
          f("textarea", "What should TLfC leadership address before the 2027 season?", { wide: true }),
          f("textarea", "Suggestions for offseason rule changes / the Operations Manual", { wide: true })
        ] },
        { title: "Your details", fields: [req(f("text", "Your name", { auto: "name" })), req(f("email", "Email", { auto: "email" }))] }
      ]
    },

    "streaming-survey": {
      title: "Streaming Survey (TLfC x DT Sports)", pdf: "1t2Vzt1iXzpaTuAF3DqV_zd7qeKOBBuyI",
      intro: "Help DT Sports plan next season's broadcasts.",
      sections: [
        { title: "Your details", fields: [req(f("team", "Club"))].concat(person("", true, false)) },
        { title: "Streaming", fields: [
          f("radio", "How will you produce your home match streams?", { options: ["Internal production crew", "Contracted production crew", "Single camera operator", "AI camera"] }),
          req(f("radio", "Will you sell streaming sponsorships for your broadcasts?", { options: YN })),
          f("url", "Link to your club branding guidelines", { wide: true, placeholder: "https://" })
        ] }
      ]
    }
  };
  // match resource cards by the PDF's Drive file ID (and by title as a fallback)
  var BY_ID = {}; Object.keys(FORMS).forEach(function (k) { FORMS[k].key = k; BY_ID[FORMS[k].pdf] = k; });

  /* ---------------- styles ---------------- */
  var css = [
    ".tlfm-badge{display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;font-weight:700;color:#ff671f}",
    ".tlfm-badge:before{content:'';width:6px;height:6px;border-radius:50%;background:#ff671f}",
    ".tlfm-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(15,15,17,.55);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:flex;justify-content:center;align-items:flex-start;overflow-y:auto;padding:40px 16px;opacity:0;transition:opacity .2s}",
    ".tlfm-ov.is-on{opacity:1}",
    ".tlfm{--ink:#111;--ink2:#555;--ink3:#8a8a8a;--line:#e3e3e3;--soft:#f5f5f4;--acc:#ff671f;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:var(--ink);background:#fff;width:100%;max-width:780px;border-radius:20px;box-shadow:0 30px 80px rgba(0,0,0,.3);overflow:hidden;transform:translateY(12px);transition:transform .25s;-webkit-font-smoothing:antialiased;text-align:left}",
    ".tlfm-ov.is-on .tlfm{transform:none}",
    ".tlfm *{box-sizing:border-box}",
    ".tlfm-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 24px;background:#151516;color:#fff}",
    ".tlfm-head h2{margin:0!important;font:700 19px/1.2 'Helvetica Neue',Helvetica,Arial,sans-serif!important;color:#fff!important;letter-spacing:-.01em;text-transform:none!important}",
    ".tlfm-head small{display:block;font-size:12px;font-weight:600;color:#ff9a62;margin-bottom:3px}",
    ".tlfm-x{flex:none;width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:20px;line-height:1;cursor:pointer}",
    ".tlfm-x:hover{background:var(--acc)}",
    ".tlfm-body{padding:22px 24px 8px}",
    ".tlfm-intro{margin:0 0 6px!important;font-size:15px!important;line-height:1.6!important;color:var(--ink2)!important}",
    ".tlfm-pdf{display:inline-block;font-size:13px;font-weight:600;color:var(--ink2)!important;text-decoration:underline!important;text-decoration-color:var(--acc)!important;text-underline-offset:3px;margin-bottom:14px}",
    ".tlfm-sec{border:1px solid var(--line);border-radius:14px;padding:18px 18px 6px;margin:14px 0}",
    ".tlfm-sec h3{margin:0 0 4px!important;font:700 15px/1.3 'Helvetica Neue',Helvetica,Arial,sans-serif!important;color:var(--ink)!important;text-transform:none!important;letter-spacing:0!important}",
    ".tlfm-note{margin:0 0 8px!important;font-size:13px!important;color:var(--ink3)!important}",
    ".tlfm-opt{border:1px dashed var(--line);border-radius:14px;margin:14px 0}",
    ".tlfm-opt>summary{list-style:none;cursor:pointer;padding:14px 18px;font-weight:700;font-size:14px;color:var(--ink2)}",
    ".tlfm-opt>summary::-webkit-details-marker{display:none}",
    ".tlfm-opt>summary:before{content:'+';display:inline-block;width:18px;color:var(--acc);font-weight:700}",
    ".tlfm-opt[open]>summary:before{content:'–'}",
    ".tlfm-opt .tlfm-sec{border:0;margin:0;padding-top:0}",
    ".tlfm-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px 14px;margin-top:10px}",
    ".tlfm-f{grid-column:span 3;margin-bottom:12px;min-width:0}",
    ".tlfm-f.is-wide{grid-column:1/-1}.tlfm-f.is-small{grid-column:span 2}",
    ".tlfm-f.is-hidden{display:none}",
    ".tlfm-l{display:block;font-size:13px;font-weight:600;color:var(--ink);margin-bottom:6px;line-height:1.35}",
    ".tlfm-l i{font-style:normal;color:var(--acc)}",
    ".tlfm-h{display:block;font-size:12px;color:var(--ink3);margin:-2px 0 6px;line-height:1.4}",
    ".tlfm input[type=text],.tlfm input[type=email],.tlfm input[type=tel],.tlfm input[type=number],.tlfm input[type=url],.tlfm input[type=date],.tlfm input[type=time],.tlfm select,.tlfm textarea{width:100%;font:16px/1.35 'Helvetica Neue',Helvetica,Arial,sans-serif;color:var(--ink);background:#fff;border:1px solid #d6d6d6;border-radius:10px;padding:11px 12px;margin:0;box-shadow:none;-webkit-appearance:none;appearance:none;min-height:44px}",
    ".tlfm select{background-image:url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='8'><path d='M1 1l5 5 5-5' fill='none' stroke='%23111' stroke-width='1.6'/></svg>\");background-repeat:no-repeat;background-position:right 12px center;padding-right:34px}",
    ".tlfm textarea{min-height:96px;resize:vertical}",
    ".tlfm input:focus,.tlfm select:focus,.tlfm textarea:focus{outline:none;border-color:var(--acc);box-shadow:0 0 0 3px rgba(255,103,31,.18)}",
    ".tlfm .is-bad input,.tlfm .is-bad select,.tlfm .is-bad textarea,.tlfm .is-bad .tlfm-chips{border-color:#d64545!important}",
    ".tlfm-err{display:none;font-size:12px;color:#d64545;margin-top:5px}.is-bad .tlfm-err{display:block}",
    ".tlfm-chips{display:flex;flex-wrap:wrap;gap:8px;border:1px solid transparent;border-radius:12px}",
    ".tlfm-chip{position:relative}",
    ".tlfm-chip input{position:absolute;opacity:0;pointer-events:none}",
    ".tlfm-chip span{display:inline-flex;align-items:center;min-height:40px;padding:9px 14px;border:1px solid #d6d6d6;border-radius:999px;font-size:14px;line-height:1.25;color:var(--ink);background:#fff;cursor:pointer;transition:background .15s,border-color .15s,color .15s;user-select:none}",
    ".tlfm-chip span:hover{border-color:#999}",
    ".tlfm-chip input:checked+span{background:#151516;border-color:#151516;color:#fff}",
    ".tlfm-chip input:focus-visible+span{box-shadow:0 0 0 3px rgba(255,103,31,.35)}",
    ".tlfm-scale{display:flex;gap:8px;align-items:center;flex-wrap:wrap}",
    ".tlfm-scale .tlfm-chip span{width:44px;justify-content:center;padding:9px 0}",
    ".tlfm-scale em{font-style:normal;font-size:12px;color:var(--ink3)}",
    ".tlfm-rank{display:grid;gap:8px}",
    ".tlfm-rank label{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:14px;border:1px solid var(--line);border-radius:10px;padding:6px 6px 6px 12px}",
    ".tlfm-rank select{width:76px;min-height:38px;padding:7px 28px 7px 10px}",
    ".tlfm-confirm{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45;color:var(--ink2);cursor:pointer}",
    ".tlfm-confirm input{width:20px;height:20px;margin:1px 0 0;accent-color:#ff671f;flex:none}",
    ".tlfm-file{border:1.5px dashed #cfcfcf;border-radius:12px;padding:14px;text-align:center;font-size:14px;color:var(--ink2);cursor:pointer;background:var(--soft)}",
    ".tlfm-file:hover{border-color:var(--acc)}",
    ".tlfm-file input{display:none}",
    ".tlfm-files{list-style:none;margin:8px 0 0!important;padding:0!important;font-size:13px;color:var(--ink2)}",
    ".tlfm-files li{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--line);list-style:none!important}",
    ".tlfm-files button{border:0;background:none;color:#d64545;cursor:pointer;font-size:13px}",
    ".tlfm-foot{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 24px;background:rgba(255,255,255,.96);border-top:1px solid var(--line)}",
    ".tlfm-foot p{margin:0!important;font-size:12px!important;color:var(--ink3)!important}",
    ".tlfm-go{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:10px;background:#151516;color:#fff;font:600 15px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;padding:14px 22px;cursor:pointer;white-space:nowrap}",
    ".tlfm-go:hover{background:var(--acc)}",
    ".tlfm-go[disabled]{opacity:.6;cursor:wait}",
    ".tlfm-msg{margin:10px 0 0!important;padding:12px 14px;border-radius:10px;background:#fdecec;color:#a33!important;font-size:14px!important;display:none}",
    ".tlfm-done{padding:56px 28px;text-align:center}",
    ".tlfm-done b{display:grid;place-items:center;width:64px;height:64px;margin:0 auto 18px;border-radius:50%;background:#ff671f;color:#fff;font-size:30px}",
    ".tlfm-done h3{margin:0 0 8px!important;font:700 22px/1.2 'Helvetica Neue',Helvetica,Arial,sans-serif!important;color:var(--ink)!important;text-transform:none!important}",
    ".tlfm-done p{margin:0 auto 22px!important;max-width:420px;color:var(--ink2)!important;font-size:15px!important;line-height:1.55!important}",
    ".tlfm-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}",
    "html.tlfm-lock,html.tlfm-lock body{overflow:hidden!important}",
    "@media (max-width:640px){.tlfm-ov{padding:0}.tlfm{border-radius:0;min-height:100%;max-width:none}.tlfm-head{padding:14px 16px;padding-top:calc(14px + env(safe-area-inset-top))}.tlfm-body{padding:16px 16px 4px}.tlfm-sec{padding:14px 14px 4px}.tlfm-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.tlfm-f,.tlfm-f.is-small{grid-column:1/-1}.tlfm-f.is-small{grid-column:span 1}.tlfm-foot{padding:12px 16px calc(12px + env(safe-area-inset-bottom))}.tlfm-foot p{display:none}.tlfm-go{width:100%;justify-content:center}}",
    "@media (prefers-reduced-motion:reduce){.tlfm-ov,.tlfm{transition:none}}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ---------------- team list (from the public sheet) ---------------- */
  var teams = [];
  try {
    fetch("https://docs.google.com/spreadsheets/d/" + CONFIG.sheetId + "/gviz/tq?tqx=out:json&headers=1&sheet=Teams").then(function (r) { return r.text(); }).then(function (t) {
      var j = JSON.parse(t.slice(t.indexOf("(") + 1, t.lastIndexOf(")")));
      teams = (j.table.rows || []).map(function (r) { return r.c && r.c[0] && r.c[0].v ? String(r.c[0].v).trim() : ""; }).filter(Boolean).sort();
      var dl = document.getElementById("tlfm-teams"); if (dl) dl.innerHTML = teams.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("");
    }).catch(function () {});
  } catch (e) {}

  /* ---------------- render ---------------- */
  var uid = 0;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isoDay(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  function fieldHTML(fd) {
    var id = "tlfm" + (++uid); fd._id = id;
    var cls = "tlfm-f" + (fd.wide || /^(textarea|checks|rank|confirm|file|scale)$/.test(fd.type) ? " is-wide" : fd.small ? " is-small" : "");
    var r = fd.req ? " required" : "", lab = '<label class="tlfm-l" for="' + id + '">' + esc(fd.label) + (fd.req ? " <i>*</i>" : "") + "</label>";
    var help = fd.help ? '<span class="tlfm-h">' + esc(fd.help) + "</span>" : "";
    var ph = fd.placeholder ? ' placeholder="' + esc(fd.placeholder) + '"' : "";
    var ac = ' autocomplete="' + (fd.auto || "off") + '"';
    var inner = "";
    switch (fd.type) {
      case "text": case "email": case "tel": case "url": case "number":
        inner = '<input type="' + fd.type + '" id="' + id + '"' + r + ph + ac + (fd.pattern ? ' pattern="' + fd.pattern + '"' : "") + (fd.min != null ? ' min="' + fd.min + '"' : "") + (fd.max != null ? ' max="' + fd.max + '"' : "") + (fd.type === "tel" ? ' inputmode="tel"' : "") + ">"; break;
      case "team":
        inner = '<input type="text" id="' + id + '" list="tlfm-teams"' + r + ' autocomplete="organization" placeholder="Start typing your club">'; break;
      case "date":
        var mn = fd.minDays != null ? ' min="' + isoDay(new Date(Date.now() + fd.minDays * 864e5)) + '"' : "";
        inner = '<input type="date" id="' + id + '"' + r + mn + (fd.today ? ' value="' + isoDay(new Date()) + '"' : "") + ">"; break;
      case "time":
        inner = '<input type="time" id="' + id + '"' + r + ' step="300">'; break;
      case "textarea":
        inner = '<textarea id="' + id + '"' + r + ph + ' rows="' + (fd.rows || 4) + '"></textarea>'; break;
      case "select":
        inner = '<select id="' + id + '"' + r + ac + '><option value="">Select…</option>' + fd.options.map(function (o) { return "<option>" + esc(o) + "</option>"; }).join("") + "</select>"; break;
      case "radio": case "checks":
        inner = '<div class="tlfm-chips" role="' + (fd.type === "radio" ? "radiogroup" : "group") + '" aria-label="' + esc(fd.label) + '">' + fd.options.map(function (o, i) {
          return '<label class="tlfm-chip"><input type="' + (fd.type === "radio" ? "radio" : "checkbox") + '" name="' + id + '" value="' + esc(o) + '"' + (i === 0 && fd.type === "radio" ? ' id="' + id + '"' : "") + "><span>" + esc(o) + "</span></label>";
        }).join("") + "</div>"; break;
      case "scale":
        inner = '<div class="tlfm-scale" role="radiogroup"><em>' + esc(fd.low) + "</em>" + [1, 2, 3, 4, 5].map(function (n) { return '<label class="tlfm-chip"><input type="radio" name="' + id + '" value="' + n + '"' + (n === 1 ? ' id="' + id + '"' : "") + "><span>" + n + "</span></label>"; }).join("") + "<em>" + esc(fd.high) + "</em></div>"; break;
      case "rank":
        inner = '<div class="tlfm-rank">' + fd.options.map(function (o, i) { return "<label><span>" + esc(o) + '</span><select data-rank="' + esc(o) + '"' + (i === 0 ? ' id="' + id + '"' : "") + '><option value="">–</option>' + fd.options.map(function (_, n) { return "<option>" + (n + 1) + "</option>"; }).join("") + "</select></label>"; }).join("") + "</div>"; break;
      case "confirm":
        return '<div class="' + cls + '" data-f="' + id + '"><label class="tlfm-confirm"><input type="checkbox" id="' + id + '"' + r + "><span>" + esc(fd.label) + '</span></label><span class="tlfm-err">Please confirm before submitting.</span></div>';
      case "file":
        inner = '<label class="tlfm-file" for="' + id + '"><input type="file" id="' + id + '"' + (fd.multiple ? " multiple" : "") + (fd.accept ? ' accept="' + fd.accept + '"' : "") + "><b>Add files</b> or drop them here</label><ul class=\"tlfm-files\"></ul>"; break;
    }
    return '<div class="' + cls + '" data-f="' + id + '">' + lab + help + inner + '<span class="tlfm-err">' + (fd.type === "email" ? "Enter a valid email." : "This is required.") + "</span></div>";
  }
  function sectionHTML(sec) {
    var body = '<div class="tlfm-sec">' + (sec.optional ? "" : "<h3>" + esc(sec.title) + "</h3>") + (sec.note ? '<p class="tlfm-note">' + esc(sec.note) + "</p>" : "") + '<div class="tlfm-grid">' + sec.fields.map(fieldHTML).join("") + "</div></div>";
    return sec.optional ? '<details class="tlfm-opt"><summary>' + esc(sec.title.replace(" (optional)", "")) + " (optional)</summary>" + body + "</details>" : body;
  }
  function allFields(form) { var a = []; form.sections.forEach(function (s) { s.fields.forEach(function (x) { a.push(x); }); }); return a; }

  var ov = null, lastFocus = null;
  function close() {
    if (!ov) return; ov.classList.remove("is-on"); document.documentElement.classList.remove("tlfm-lock");
    var o = ov; ov = null; setTimeout(function () { o.remove(); }, 200);
    try { if (location.hash.indexOf("#form-") === 0) history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (lastFocus) try { lastFocus.focus(); } catch (e) {}
  }
  function open(key) {
    var form = FORMS[key]; if (!form) return;
    if (ov) close();
    lastFocus = document.activeElement; uid = 0;
    ov = document.createElement("div"); ov.className = "tlfm-ov";
    ov.innerHTML = '<div class="tlfm" role="dialog" aria-modal="true" aria-labelledby="tlfm-title"><form novalidate>' +
      '<div class="tlfm-head"><div><small>Club resources</small><h2 id="tlfm-title">' + esc(form.title) + '</h2></div><button type="button" class="tlfm-x" aria-label="Close">×</button></div>' +
      '<div class="tlfm-body"><p class="tlfm-intro">' + esc(form.intro) + "</p>" +
      '<a class="tlfm-pdf" href="https://drive.google.com/file/d/' + form.pdf + '/view" target="_blank" rel="noopener">Prefer paper? Download the PDF</a>' +
      form.sections.map(sectionHTML).join("") +
      '<div class="tlfm-hp" aria-hidden="true"><label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<p class="tlfm-msg" role="alert"></p></div>' +
      '<div class="tlfm-foot"><p>Fields marked <span style="color:#ff671f">*</span> are required. Goes straight to the league office.</p><button type="submit" class="tlfm-go">Submit</button></div>' +
      '</form></div><datalist id="tlfm-teams">' + teams.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("") + "</datalist>";
    document.body.appendChild(ov); document.documentElement.classList.add("tlfm-lock");
    requestAnimationFrame(function () { ov.classList.add("is-on"); });
    var el = ov.querySelector(".tlfm"), fm = ov.querySelector("form"), fields = allFields(form);
    ov.querySelector(".tlfm-x").onclick = close;
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) close(); });
    el.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    try { history.replaceState(null, "", "#form-" + key); } catch (e) {}
    setTimeout(function () { var first = el.querySelector(".tlfm-body input:not([type=hidden]),.tlfm-body select,.tlfm-body textarea"); if (first && window.innerWidth > 640) first.focus({ preventScroll: true }); else el.querySelector(".tlfm-x").focus({ preventScroll: true }); }, 60);

    // files
    var picked = {};
    fields.filter(function (x) { return x.type === "file"; }).forEach(function (fd) {
      picked[fd._id] = [];
      var box = el.querySelector('[data-f="' + fd._id + '"]'), inp = box.querySelector("input"), list = box.querySelector(".tlfm-files"), drop = box.querySelector(".tlfm-file");
      function draw() { list.innerHTML = picked[fd._id].map(function (fl, i) { return "<li><span>" + esc(fl.name) + " · " + Math.max(1, Math.round(fl.size / 1024)) + ' KB</span><button type="button" data-i="' + i + '">Remove</button></li>'; }).join(""); }
      function add(fs) { Array.prototype.forEach.call(fs, function (fl) { if (fl.size > CONFIG.maxFileMB * 1048576) { alert(fl.name + " is over " + CONFIG.maxFileMB + " MB."); return; } if (picked[fd._id].length < 6) picked[fd._id].push(fl); }); draw(); }
      inp.addEventListener("change", function () { add(inp.files); inp.value = ""; });
      list.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { picked[fd._id].splice(+b.dataset.i, 1); draw(); } });
      ["dragover", "dragenter"].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.style.borderColor = "#ff671f"; }); });
      ["dragleave", "drop"].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.style.borderColor = ""; if (t === "drop") add(e.dataTransfer.files); }); });
    });

    // values + conditional fields
    function val(fd) {
      var box = el.querySelector('[data-f="' + fd._id + '"]'); if (!box) return "";
      if (fd.type === "radio" || fd.type === "scale") { var c = box.querySelector("input:checked"); return c ? c.value : ""; }
      if (fd.type === "checks") return Array.prototype.map.call(box.querySelectorAll("input:checked"), function (c) { return c.value; }).join(", ");
      if (fd.type === "rank") return Array.prototype.map.call(box.querySelectorAll("select"), function (s) { return s.value ? s.value + ". " + s.dataset.rank : ""; }).filter(Boolean).sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); }).join("; ");
      if (fd.type === "confirm") return box.querySelector("input").checked ? "Yes" : "";
      if (fd.type === "file") return (picked[fd._id] || []).length ? picked[fd._id].length + " file(s)" : "";
      var i = box.querySelector("input,select,textarea"); return i ? i.value.trim() : "";
    }
    function byLabel(l) { return fields.filter(function (x) { return x.label === l; })[0]; }
    function visible(fd) { if (!fd.show) return true; var dep = byLabel(fd.show[0]); return dep && val(dep) === fd.show[1]; }
    function sync() { fields.forEach(function (fd) { if (fd.show) el.querySelector('[data-f="' + fd._id + '"]').classList.toggle("is-hidden", !visible(fd)); }); }
    fm.addEventListener("change", function (e) { sync(); var b = e.target.closest(".tlfm-f"); if (b) b.classList.remove("is-bad"); });
    fm.addEventListener("input", function (e) { var b = e.target.closest(".tlfm-f"); if (b) b.classList.remove("is-bad"); });
    sync();

    function sectionOf(fd) { return form.sections.filter(function (s) { return s.fields.indexOf(fd) >= 0; })[0]; }
    function needed(fd) {
      if (!fd.req || !visible(fd)) return false;
      var s = sectionOf(fd); if (s && s.optional) return false;
      return true;
    }
    function check() {
      var bad = null;
      fields.forEach(function (fd) {
        var box = el.querySelector('[data-f="' + fd._id + '"]'), v = val(fd), wrong = false;
        if (needed(fd) && !v) wrong = true;
        // an optional contact that was started needs its email to be valid
        if (v && fd.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) wrong = true;
        if (v && fd.pattern && !new RegExp("^(?:" + fd.pattern + ")$").test(v)) wrong = true;
        box.classList.toggle("is-bad", wrong);
        if (wrong && !bad) bad = box;
      });
      if (bad) {
        var d = bad.closest("details"); if (d) d.open = true;
        bad.scrollIntoView({ behavior: "smooth", block: "center" });
        var i = bad.querySelector("input,select,textarea"); if (i) setTimeout(function () { try { i.focus({ preventScroll: true }); } catch (e) {} }, 300);
      }
      return !bad;
    }
    function readFile(fl) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(",")[1] || ""); }; r.onerror = rej; r.readAsDataURL(fl); }); }

    fm.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = el.querySelector(".tlfm-msg"); msg.style.display = "none";
      if (!check()) return;
      if (!CONFIG.endpoint) { msg.textContent = "Online submission isn't switched on yet. Please download the PDF for now."; msg.style.display = "block"; return; }
      var btn = el.querySelector(".tlfm-go"); btn.disabled = true; btn.textContent = "Sending…";
      var out = [], email = "", name = "", club = "", jobs = [];
      fields.forEach(function (fd) {
        if (fd.type === "file") { (picked[fd._id] || []).forEach(function (fl) { jobs.push(readFile(fl).then(function (b64) { return { field: fd.label, name: fl.name, type: fl.type, data: b64 }; })); }); return; }
        if (!visible(fd)) return;
        var v = val(fd);
        out.push({ label: fd.label, value: v });
        if (!email && fd.type === "email" && v) email = v;
        if (!name && /name$/i.test(fd.label) && fd.type === "text" && v && !/club|team|venue|facility|owner/i.test(fd.label)) name = v;
        if (!club && fd.type === "team" && v) club = v;
      });
      Promise.all(jobs).then(function (files) {
        return fetch(CONFIG.endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ form: form.key, title: form.title, fields: out, files: files, email: email, name: name, club: club, website: fm.website.value, page: location.href }) });
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || "failed");
        el.querySelector("form").innerHTML = '<div class="tlfm-head"><div><small>Club resources</small><h2>' + esc(form.title) + '</h2></div><button type="button" class="tlfm-x" aria-label="Close">×</button></div>' +
          '<div class="tlfm-done"><b>✓</b><h3>Thanks, it\'s submitted</h3><p>Your ' + esc(form.title.replace(/\s*\(.*\)$/, "")) + " went straight to the league office" + (email ? ". We'll reply to " + esc(email) : "") + '.</p><button type="button" class="tlfm-go">Done</button></div>';
        el.querySelectorAll(".tlfm-x,.tlfm-done .tlfm-go").forEach(function (b) { b.onclick = close; });
        el.scrollIntoView ? ov.scrollTop = 0 : 0;
      }).catch(function () {
        btn.disabled = false; btn.textContent = "Submit";
        msg.textContent = "Sorry, that didn't go through. Check your connection and try again, or download the PDF and email it to the league office.";
        msg.style.display = "block";
      });
    });
  }

  /* ---------------- hook up the resource cards ---------------- */
  function keyFor(a) {
    var h = a.getAttribute("href") || "", m = h.match(/\/d\/([A-Za-z0-9_-]{20,})/) || h.match(/[?&]id=([A-Za-z0-9_-]{20,})/);
    if (m && BY_ID[m[1]]) return BY_ID[m[1]];
    var t = (a.querySelector("b") || a).textContent.trim().toLowerCase();
    for (var k in FORMS) if (FORMS[k].title.toLowerCase() === t) return k;
    return "";
  }
  function enhance(root) {
    (root || document).querySelectorAll("a.tlrs-item:not([data-tlfm])").forEach(function (a) {
      var k = keyFor(a); a.setAttribute("data-tlfm", k || "-"); if (!k) return;
      a.removeAttribute("target");
      var ico = a.querySelector(".tlrs-ico"); if (ico) { ico.textContent = "FORM"; ico.classList.remove("tlrs-ico--pdf"); }
      var txt = a.querySelector("div"); if (txt && !txt.querySelector(".tlfm-badge")) txt.insertAdjacentHTML("beforeend", '<span class="tlfm-badge">Fill out online</span>');
      a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(k); });
    });
  }
  enhance();
  new MutationObserver(function () { enhance(); }).observe(document.body, { childList: true, subtree: true });
  function fromHash() { var m = location.hash.match(/^#form-([a-z-]+)/); if (m && FORMS[m[1]] && !ov) open(m[1]); }
  window.addEventListener("hashchange", fromHash); fromHash();
  window.TLFCForms = { open: open, forms: FORMS };
})();
