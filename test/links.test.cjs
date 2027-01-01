const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { JSDOM, VirtualConsole } = require("jsdom");

function slice(route, date, arrivalDate = date) {
  const segments = route.slice(1).map((code, i) => {
    const leg = {
      origin: { code: route[i] },
      destination: { code },
      departure: date + "T19:15-05:00",
      arrival: arrivalDate + "T08:00+00:00",
    };
    return {
      ...leg,
      carrier: { code: "AA" },
      flight: { number: 100 + i },
      bookingInfos: [{ bookingCode: "J", cabin: "BUSINESS" }],
      legs: [leg],
    };
  });
  return {
    segments,
    origin: segments[0].origin,
    destination: segments.at(-1).destination,
    departure: segments[0].departure,
    arrival: segments.at(-1).arrival,
  };
}

const out = slice(["JFK", "LHR"], "2027-12-31", "2028-01-01");
const back = slice(["LHR", "JFK"], "2028-01-08");

async function render(
  t,
  slices,
  pax,
  showAllAirlines = 0,
  { displayTotal = "USD1,500.50", fareCode = "J+X", enableAffiliates = 0 } = {},
) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  for (const name of ["warn", "error", "jsdomError"])
    virtualConsole.on(name, (...args) => errors.push(args.join(" ")));
  const { window } = new JSDOM(
    `<app-root>
    <div class="mat-step-header" aria-selected="true"></div>
    <div class="info-container"></div>
    <div><i></i><i></i><i></i><button class="share-button"></button></div>
    </app-root>`,
    {
      runScripts: "outside-only",
      url: "https://matrix.itasoftware.com/",
      virtualConsole,
    },
  );
  t.after(() => window.close());
  const { document } = window;
  Object.assign(window, { TextEncoder, TextDecoder });
  window.localStorage.setItem(
    "mptUserSettings",
    JSON.stringify({ showAllAirlines, enableAffiliates }),
  );
  window.navigator.clipboard = {
    writeText() {
      throw Error("Unexpected clipboard write");
    },
  };
  const bookingInfos = slices.flatMap((s) =>
    s.segments.map((seg) => ({
      segment: { origin: seg.origin.code, destination: seg.destination.code },
      bookingCode: seg.bookingInfos[0].bookingCode,
    })),
  );
  const details = {
    displayTotal,
    passengerCount: Object.values(pax).reduce((a, b) => a + b, 0),
    itinerary: { slices, distance: { value: 3000 } },
    pricings: [{ ext: { pax } }],
    tickets: [
      {
        pricings: [
          {
            fares: [
              {
                carrier: slices[0].segments[0].carrier.code,
                code: fareCode,
                bookingInfos,
              },
            ],
          },
        ],
      },
    ],
  };
  document.querySelector("button").onclick = () =>
    window.navigator.clipboard.writeText(JSON.stringify(details));
  window.eval(fs.readFileSync("ita-matrix-powertools.user.js", "utf8"));
  for (
    let i = 0;
    i < 100 && !document.querySelector(".powertoolsitem") && !errors.length;
    i++
  )
    await new Promise((resolve) => setTimeout(resolve, 50));
  assert.deepEqual(errors, []);
  const links = () => [...document.querySelectorAll("li label > a")];
  assert.ok(links().length >= 15);
  for (const a of document.querySelectorAll("li a")) {
    assert.match(a.href, /^https:\/\//);
    assert.doesNotMatch(
      a.href,
      /undefined|NaN|alitalia\.com|booking\.lan\.com/,
    );
  }
  const url = (name) => {
    const a = links().find((a) => a.textContent === "Use " + name);
    return a && new URL(a.href);
  };
  return { url, document, links };
}

test("one-way, cross-year departure, all provider factories and regional links", async (t) => {
  const { url, document } = await render(t, [out], { adults: 2 }, 1);
  const trip = url("Trip.com");
  assert.equal(trip.hostname, "www.trip.com");
  assert.equal(trip.pathname, "/flights/showfarefirst");
  assert.deepEqual(Object.fromEntries(trip.searchParams), {
    dcity: "jfk",
    acity: "lhr",
    ddate: "2027-12-31",
    triptype: "ow",
    class: "c",
    quantity: "2",
    childqty: "0",
    babyqty: "0",
    curr: "USD",
  });
  assert.equal(
    url("Expedia").searchParams.get("leg1"),
    "from:JFK,to:LHR,departure:12/31/2027TANYT",
  );
  assert.equal(url("British Airways").searchParams.get("p"), "USD1500.50");
  assert.match(url("KLM").searchParams.get("trip"), /@1915/);
  assert.equal(url("BudgetAir").hostname, "www.budgetair.nl");
  assert.equal(url("FlightHub").searchParams.get("FareBasis1"), "J+X");
  assert.equal(url("Southwest").href, "https://www.southwest.com/air/booking/");
  assert.equal(url("Alaska").searchParams.get("RT"), "false");
  assert.equal(url("Alaska").searchParams.has("DD"), false);
  assert.equal(url("Alaska").searchParams.get("A"), "2");
  assert.equal(url("Emirates").searchParams.get("TID"), "OW");
  assert.equal(url("Agoda").searchParams.get("searchType"), "1");
  assert.equal(url("Agoda").searchParams.has("returnDate"), false);
  assert.equal(url("BudgetAir").searchParams.has("in0_date"), false);
  assert.match(url("eDreams").hash, /type=O;from=JFK;to=LHR;dep=2027-12-31;/);
  assert.equal(url("UIA"), undefined);
  assert.ok(url("ITA Airways"));
  document.querySelector("#mptCabintoggler").click();
  assert.equal(url("Trip.com").searchParams.get("class"), "y");
});

test("return dates, passengers and manual corrections", async (t) => {
  const { url, document } = await render(t, [out, back], {
    adults: 2,
    children: 1,
    infantsInLap: 1,
  });
  assert.equal(url("Southwest"), undefined);
  assert.equal(url("Priceline"), undefined);
  assert.equal(url("Hop2"), undefined);
  assert.equal(url("Agoda").searchParams.get("children"), "1");
  assert.equal(url("Agoda").searchParams.get("infants"), "1");
  assert.equal(url("Agoda").searchParams.get("cabinType"), "Business");
  assert.equal(url("BudgetAir").searchParams.get("cls"), "B");
  assert.equal(url("BudgetAir").searchParams.get("chd"), "1");
  assert.equal(url("BudgetAir").searchParams.get("inf"), "1");
  assert.match(url("eDreams").hash, /adults=2;children=1;infants=1;/);
  assert.equal(url("Trip.com").searchParams.get("rdate"), "2028-01-08");
  assert.equal(url("Trip.com").searchParams.get("babyqty"), "1");
  assert.equal(url("Trip.com").searchParams.get("childqty"), "1");
  const booking = url("Booking.com Flights");
  assert.equal(booking.pathname, "/flights/JFK.AIRPORT-LHR.AIRPORT/");
  assert.equal(booking.searchParams.get("return"), "2028-01-08");
  const google = Buffer.from(
    url("Google Flights").searchParams.get("tfs"),
    "base64url",
  ).toString("latin1");
  assert.match(google, /2027-12-31.*JFK.*LHR.*2028-01-08.*LHR.*JFK/s);
  // Two adults, one child and one lap infant, followed by business class.
  assert.ok(google.includes("\x40\x01\x40\x01\x40\x02\x40\x04\x48\x03"));
  assert.equal(url("Skyscanner"), undefined);
  document.querySelector("#numInfantsLap").value = "0";
  document.querySelector("#child1age").value = "7";
  document.querySelector("#child2age").value = "16";
  document.querySelector("#mtpConfirmPax").click();
  assert.equal(
    url("Skyscanner").pathname,
    "/transport/flights/jfk/lhr/271231/280108/",
  );
  assert.equal(url("Agoda").searchParams.get("adults"), "3");
  assert.equal(url("Agoda").searchParams.has("infants"), false);
  assert.equal(url("BudgetAir").searchParams.get("inf"), "0");
  assert.equal(url("Skyscanner").searchParams.get("adultsv2"), "2");
  assert.equal(url("Skyscanner").searchParams.get("childrenv2"), "7|16");
  assert.equal(
    url("Kayak").pathname,
    "/flights/JFK-LHR/2027-12-31/2028-01-08/business/3adults/children-7",
  );
  assert.equal(
    url("Momondo").pathname,
    url("Kayak").pathname.replace("/flights/", "/flight-search/"),
  );
});

test("open jaw never turns into a return journey", async (t) => {
  const { url, document } = await render(
    t,
    [out, slice(["CDG", "JFK"], "2028-01-08")],
    { adults: 1 },
    1,
  );
  assert.equal(url("Agoda"), undefined);
  assert.equal(url("Southwest"), undefined);
  assert.equal(document.querySelector('a[href*="mobile.emirates.com"]'), null);
  const alaska = url("Alaska").searchParams;
  assert.equal(alaska.get("ShoppingMethod"), "multicity");
  assert.equal(alaska.get("O2"), "CDG");
  assert.equal(alaska.get("D2"), "JFK");
  assert.equal(alaska.get("OD2"), "2028-01-08");
  assert.equal(alaska.get("RT"), "false");
  assert.equal(alaska.has("DD"), false);
  const bk = url("Booking.com Flights").searchParams;
  assert.equal(bk.get("type"), "MULTISTOP");
  assert.equal(bk.get("from"), "JFK.AIRPORT|CDG.AIRPORT");
  assert.equal(bk.get("to"), "LHR.AIRPORT|JFK.AIRPORT");
  assert.equal(bk.get("multiStopDates"), "2027-12-31|2028-01-08");
  assert.equal(bk.has("return"), false);
  checkGoogle(url("Google Flights"), 3, [
    ["JFK", "LHR", "2027-12-31"],
    ["CDG", "JFK", "2028-01-08"],
  ]);
  assert.match(
    url("Skyscanner").pathname,
    /\/d\/jfk\/2027-12-31\/lhr\/cdg\/2028-01-08\/jfk/,
  );
  assert.match(url("Expedia").searchParams.get("leg2"), /from:CDG,to:JFK/);
  assert.equal(url("BudgetAir").searchParams.get("dep2"), "CDG");
  assert.match(url("eDreams").hash, /type=M;.*from1=CDG;to1=JFK/);
  document.querySelector("#child1age").value = "7";
  document.querySelector("#mtpConfirmPax").click();
  assert.match(url("Gotogate").pathname, /\/2$/);
  const family = url("Booking.com Flights").searchParams;
  assert.equal(family.get("children"), "7");
  assert.equal(family.get("cabinClass"), "BUSINESS");
  assert.equal(family.get("multiStopDates"), bk.get("multiStopDates"));
  assert.equal(family.get("from"), bk.get("from"));
  assert.equal(url("Alaska").searchParams.get("C"), "1");
  assert.equal(url("Alaska").searchParams.get("O2"), "CDG");
  const search = Buffer.from(
    url("Google Flights").searchParams.get("tfs"),
    "base64url",
  ).toString("latin1");
  assert.ok(search.includes("\x40\x01\x40\x02\x48\x03"));
});

test("connections preserve slice endpoints and the inclusive passenger limit", async (t) => {
  const { url, links } = await render(
    t,
    [slice(["JFK", "BOS", "LHR"], "2027-12-31")],
    { adults: 9 },
  );
  assert.equal(url("Agoda").searchParams.get("arrivalTo"), "LHR");
  assert.equal(url("BudgetAir").searchParams.get("out0_arr"), "LHR");
  assert.equal(url("Trip.com").searchParams.get("acity"), "lhr");
  assert.equal(url("Trip.com").searchParams.get("quantity"), "9");
  assert.equal(links().filter((a) => a.textContent === "Use Kayak").length, 2);
});

test("partner links follow passenger edits at and above the nine-passenger limit", async (t) => {
  const { url, document } = await render(t, [out, back], { adults: 9 }, 1);
  const partners = ["FlightHub", "Justfly", "Iberia"];
  for (const site of partners)
    assert.equal(url(site).searchParams.get("Adult"), "9");
  document.querySelector("#numInfantsLap").value = "1";
  document.querySelector("#mtpConfirmPax").click();
  for (const site of partners) assert.equal(url(site), undefined, site);
  for (const a of document.querySelectorAll("li a"))
    assert.doesNotMatch(a.href, /undefined|NaN/, a.textContent);
  document.querySelector("#numAdults").value = "8";
  document.querySelector("#mtpConfirmPax").click();
  for (const site of partners) {
    assert.equal(url(site).searchParams.get("Adult"), "8");
    assert.equal(url(site).searchParams.get("InfantLap"), "1");
  }
});

test("generated userscript installs and updates from this fork", () => {
  const pkg = require("../package.json");
  const script = fs.readFileSync(pkg.main, "utf8");
  const header = script.split("// ==/UserScript==")[0];
  const repo = "fsgmhoward/ita-matrix-powertools";
  const github = `https://github.com/${repo}`;
  const raw = `https://raw.githubusercontent.com/${repo}/master`;
  const expected = {
    version: pkg.version,
    namespace: github,
    homepageURL: github,
    supportURL: `${github}/issues`,
    icon: `${raw}/icons/icon32.png`,
    icon64: `${raw}/icons/icon64.png`,
    installURL: `${raw}/${pkg.main}`,
    updateURL: `${raw}/${pkg.main}`,
    downloadURL: `${raw}/${pkg.main}`,
  };
  for (const [key, value] of Object.entries(expected)) {
    const prefix = `// @${key} `;
    const entries = header
      .split("\n")
      .filter((line) => line.startsWith(prefix));
    assert.deepEqual(entries, [prefix + value]);
  }
  assert.ok(script.includes(`${github}/blob/master/AUTHORS`));
});

function virginSlice(from, to, date, departure, arrival, number) {
  const leg = {
    origin: { code: from },
    destination: { code: to },
    departure: `${date}T${departure}+10:00`,
    arrival: `${date}T${arrival}+10:00`,
  };
  return {
    ...leg,
    segments: [
      {
        ...leg,
        legs: [leg],
        carrier: { code: "VA" },
        flight: { number },
        bookingInfos: [{ bookingCode: "M", cabin: "COACH" }],
      },
    ],
  };
}

const bneCns = virginSlice("BNE", "CNS", "2027-04-29", "06:10", "08:40", 771);
const cnsBne = virginSlice("CNS", "BNE", "2027-05-04", "06:15", "08:30", 770);

test("Brisbane–Cairns return uses public results and keeps VA771 and VA770 visible", async (t) => {
  const { url, document, links } = await render(
    t,
    [bneCns, cnsBne],
    { adults: 1 },
    0,
    { displayTotal: "AUD284.00", fareCode: "MZLT0", enableAffiliates: 1 },
  );
  const summary = document.querySelector("#powertoolslinkcontainer")
    .firstElementChild.textContent;
  assert.match(summary, /nearby airports/);
  assert.match(
    summary,
    /2027-04-29 · BNE–CNSVA771 · 06:10–08:40 \(M\) · MZLT0/,
  );
  assert.match(
    summary,
    /2027-05-04 · CNS–BNEVA770 · 06:15–08:30 \(M\) · MZLT0/,
  );
  assert.equal(url("Tripadvisor"), undefined);
  assert.equal(url("CheapTickets"), undefined);
  assert.equal(url("CheapTickets.nl").hostname, "www.cheaptickets.nl");
  assert.equal(url("BudgetAir").hostname, "www.budgetair.com.au");
  assert.match(
    links()
      .find((a) => a.textContent === "Use BudgetAir")
      .closest("li").textContent,
    /Same airline both ways/,
  );
  for (const site of ["BudgetAir", "CheapTickets.nl", "Vayama"]) {
    const link = url(site);
    assert.equal(link.pathname, "/flightresults");
    assert.deepEqual(Object.fromEntries(link.searchParams), {
      adt: "1",
      chd: "0",
      cls: "Y",
      inf: "0",
      out0_dep_all: "false",
      out0_arr_all: "false",
      out0_dep: "BNE",
      out0_arr: "CNS",
      out0_date: "2027-04-29",
      in0_date: "2027-05-04",
      airline: "va",
    });
  }
  assert.equal(url("Agoda").pathname, "/flights/results");
  assert.deepEqual(Object.fromEntries(url("Agoda").searchParams), {
    departureFrom: "BNE",
    departureFromType: "1",
    arrivalTo: "CNS",
    arrivalToType: "1",
    departDate: "2027-04-29",
    returnDate: "2027-05-04",
    searchType: "2",
    adults: "1",
    cabinType: "Economy",
    currency: "AUD",
  });
  const au = new URL(
    document.querySelector('a[href^="https://www.expedia.com.au/"]').href,
  );
  assert.equal(
    au.searchParams.get("leg1"),
    "from:BNE,to:CNS,departure:29/4/2027TANYT",
  );
  assert.equal(
    au.searchParams.get("leg2"),
    "from:CNS,to:BNE,departure:4/5/2027TANYT",
  );
  assert.match(url("Expedia").searchParams.get("leg2"), /05\/04\/2027TANYT/);
  for (const site of ["eDreams", "Opodo", "Travellink"])
    assert.match(
      url(site).hash,
      /type=R;from=BNE;to=CNS;dep=2027-04-29;ret=2027-05-04;/,
    );
  const anchor = links().find((a) => a.textContent === "Use eDreams");
  assert.ok(
    anchor.dispatchEvent(
      new document.defaultView.MouseEvent("click", { cancelable: true }),
    ),
  );
  assert.match(url("Priceline").pathname, /BNE-CNS-20270429\/CNS-BNE-20270504/);
  assert.match(
    links()
      .find((a) => a.textContent === "Use Priceline")
      .closest("li").textContent,
    /reordered/,
  );
  for (const a of document.querySelectorAll("li a"))
    assert.doesNotMatch(
      a.href,
      /checkout\/googleflights|CheapFlightsSearchResults|agoda\.com\/bookings\/details/,
    );
});

test("three-city searches preserve every leg and date", async (t) => {
  const { url } = await render(
    t,
    [
      bneCns,
      slice(["CNS", "SYD"], "2027-05-04"),
      slice(["SYD", "BNE"], "2027-05-07"),
    ],
    { adults: 2 },
  );
  const params = url("BudgetAir").searchParams;
  assert.equal(params.has("airline"), false);
  assert.equal(params.has("in0_date"), false);
  assert.deepEqual(
    [1, 2, 3].map((i) =>
      ["dep", "arr", "date"].map((key) => params.get(key + i)),
    ),
    [
      ["BNE", "CNS", "2027-04-29"],
      ["CNS", "SYD", "2027-05-04"],
      ["SYD", "BNE", "2027-05-07"],
    ],
  );
  assert.equal(url("Agoda"), undefined);
  assert.match(url("eDreams").hash, /dep2=2027-05-07;from2=SYD;to2=BNE/);
});

test("omit searches that cannot represent an infant in a separate seat", async (t) => {
  const { url } = await render(t, [bneCns, cnsBne], {
    adults: 1,
    infantsInSeat: 1,
  });
  for (const name of ["CheapOair", "OneTravel"]) {
    assert.equal(url(name).searchParams.get("is"), "1");
    assert.equal(url(name).searchParams.get("il"), "0");
  }
  for (const name of ["Kayak", "Momondo"])
    assert.match(url(name).pathname, /children-1S$/);
  const google = Buffer.from(
    url("Google Flights").searchParams.get("tfs"),
    "base64url",
  );
  assert.ok(google.includes(Buffer.from([0x40, 1, 0x40, 3, 0x48, 1])));
  for (const name of [
    "Booking.com Flights",
    "Trip.com",
    "Agoda",
    "Priceline",
    "Hop2",
    "BudgetAir",
    "Vayama",
    "CheapTickets.nl",
    "eDreams",
    "Opodo",
    "Travellink",
  ])
    assert.equal(url(name), undefined);
});

// Exercise the complete sidebar, including airlines normally hidden for VA.
// Check each provider's own date format and the order of the travel dates.
function checkGoogle(url, type, legs) {
  assert.equal(url.pathname, "/travel/flights/search");
  const bytes = Buffer.from(url.searchParams.get("tfs"), "base64url");
  // Field 19 is the trip type. Each field 3 contains a dated airport pair.
  assert.deepEqual([...bytes.subarray(-3)], [0x98, 0x01, type]);
  const fields = [
    ...bytes
      .toString("latin1")
      .matchAll(
        /(\d{4}-\d{2}-\d{2})\x6a\x07\x08\x01\x12\x03([A-Z]{3})\x72\x07\x08\x01\x12\x03([A-Z]{3})/g,
      ),
  ];
  assert.deepEqual(
    fields.map(([, day, from, to]) => [from, to, day]),
    legs,
  );
}

const cnsSyd = virginSlice("CNS", "SYD", "2027-05-04", "09:00", "12:00", 1418);
const sydBne = virginSlice("SYD", "BNE", "2027-05-07", "11:00", "12:30", 935);
for (const [scenario, flights, googleType] of [
  ["one way", [bneCns], 2],
  ["return", [bneCns, cnsBne], 1],
  ["two successive flights", [bneCns, cnsSyd], 3],
  [
    "open jaw",
    [bneCns, virginSlice("SYD", "BNE", "2027-05-04", "11:00", "12:30", 935)],
    3,
  ],
  ["three cities", [bneCns, cnsSyd, sydBne], 3],
]) {
  test(`all providers handle ${scenario} or offer a documented fallback`, async (t) => {
    const multi = googleType === 3;
    const { url, document, links } = await render(
      t,
      flights,
      { adults: 1 },
      1,
      { displayTotal: "AUD510.00", fareCode: "MZLT0" },
    );
    const dates = flights.map((leg) => leg.departure.slice(0, 10));
    const airports = new Set(
      flights.flatMap((leg) => [leg.origin.code, leg.destination.code]),
    );
    const checked = new Set();
    function check(sites, values = dates) {
      for (const site of sites) {
        const link = url(site);
        assert.ok(link, `missing ${site}`);
        const href = decodeURIComponent(link.href).toUpperCase();
        for (const code of airports)
          assert.ok(href.includes(code), `${site} lost ${code}`);
        let start = 0;
        for (const value of values.slice(0, dates.length)) {
          const position = href.indexOf(value.toUpperCase(), start);
          assert.ok(position >= 0, `${site} lost or reordered ${value}`);
          start = position + value.length;
        }
        checked.add(site);
      }
    }
    const manual = ["China Southern", "Etihad", "ITA Airways", "Olympic Air"];
    assert.equal(
      url("China Southern").href,
      multi
        ? "https://b2c.csair.com/B2C40/newTrips/static/main/page/search/index.html?fl=M&orderChannel=JPSS-YDXC&lang=en"
        : "https://www.csair.com/en/",
    );
    if (multi) {
      assert.equal(url("Agoda"), undefined);
      manual.push("Trip.com", "Emirates", "Jetcost", "LATAM");
      assert.equal(url("Trip.com").href, "https://www.trip.com/flights/");
      assert.equal(
        url("Emirates").href,
        "https://www.emirates.com/english/book/",
      );
      assert.equal(url("Jetcost").href, "https://us.jetcost.com/en");
      assert.equal(url("LATAM").href, "https://www.latamairlines.com/us/en");
    } else {
      check(["Agoda", "Jetcost", "LATAM", "Trip.com"]);
      check(["Emirates"], ["29-APR-27", "04-MAY-27"]);
    }
    if (!multi || scenario === "two successive flights") {
      assert.equal(
        url("Southwest").href,
        "https://www.southwest.com/air/booking/",
      );
      manual.push("Southwest");
    } else assert.equal(url("Southwest"), undefined);
    check(["Alaska", "Booking.com Flights"]);
    const google = url("Google Flights");
    checkGoogle(
      google,
      googleType,
      flights.map((leg, i) => [
        leg.origin.code,
        leg.destination.code,
        dates[i],
      ]),
    );
    if (scenario === "return") {
      // Captured after entering both airports and dates in Google's search form.
      assert.equal(
        google.searchParams.get("tfs"),
        "CBwQAhoeEgoyMDI3LTA0LTI5agcIARIDQk5FcgcIARIDQ05TGh4SCjIwMjctMDUtMDRqBwgBEgNDTlNyBwgBEgNCTkVAAUgBcAGCAQsI____________AZgBAQ",
      );
    }
    assert.equal(google.searchParams.get("curr"), "AUD");
    checked.add("Google Flights");
    check([
      "Austrian",
      "Brussels Airlines",
      "Lufthansa",
      "Swiss",
      "Iberia",
      "FlightHub",
      "Justfly",
      "Qatar Airways",
      "BudgetAir",
      "CheapTickets.nl",
      "Vayama",
      "eDreams",
      "Opodo",
      "Travellink",
      "Kayak",
      "Momondo",
    ]);
    check(
      [
        "Air Canada",
        "Air France",
        "KLM",
        "Qantas",
        "CheapOair",
        "OneTravel",
        "Priceline",
      ],
      dates.map((day) => day.replaceAll("-", "")),
    );
    check(
      ["Expedia", "Hotwire", "Orbitz", "Travelocity", "Wotif"],
      ["04/29/2027", "05/04/2027", "05/07/2027"],
    );
    check(
      ["Delta", "Virgin Atlantic"],
      ["APR:29:2027", "MAY:04:2027", "MAY:07:2027"],
    );
    check(["British Airways"], ["29042027", "04052027", "07052027"]);
    check(["Turkish"], ["290427", "040527", "070527"]);
    check(
      ["Gotogate"],
      multi
        ? flights.map(
            (leg, i) =>
              leg.origin.code +
              leg.destination.code +
              ["29APR", "04MAY", "07MAY"][i],
          )
        : ["BNECNS29APR", "04MAY"],
    );
    check(["Skyscanner"], multi ? dates : ["270429", "270504"]);
    check(
      ["American"],
      flights.map((leg) => String(Date.parse(leg.departure))),
    );

    const pairs = flights.map(
      (leg) => leg.origin.code + "-" + leg.destination.code,
    );
    // The alternate brands in Hop2's menu encode the whole route in the key.
    const hopRoute = pairs
      .map((pair, i) => pair.replace("-", "") + dates[i])
      .join("/");
    for (const primary of links()) {
      for (const anchor of primary.closest("li").querySelectorAll("a")) {
        if (primary.textContent === "Use Hop2") {
          const key = new URL(anchor.href).searchParams.get("key").slice(2);
          assert.ok(
            Buffer.from(key, "base64").toString().includes(hopRoute),
            anchor.textContent,
          );
        } else if (
          anchor !== primary &&
          anchor.textContent !== "Booking form"
        ) {
          const href = decodeURIComponent(anchor.href).toUpperCase();
          for (const code of airports)
            assert.ok(
              href.includes(code),
              `${anchor.textContent} lost ${code}`,
            );
        }
      }
    }
    checked.add("Hop2");
    assert.equal(
      url("Where to Credit").hash,
      "#" + pairs.map((pair) => pair + "-VA-M").join("/"),
    );
    checked.add("Where to Credit");
    for (const site of manual) {
      const item = links()
        .find((a) => a.textContent === "Use " + site)
        .closest("li");
      assert.match(item.textContent, /Enter manually/);
      assert.ok(
        item.textContent.includes(
          pairs
            .map((pair, i) => pair.replace("-", "–") + " " + dates[i])
            .join(", "),
        ),
        site,
      );
      checked.add(site);
    }
    document.querySelector(".powertoolsimage")?.click();
    const mapLink = document.querySelector('a[href*="gcmap.com/mapui"]');
    assert.equal(
      new URL(mapLink.href).searchParams.get("P"),
      pairs.join(";") + ";",
    );
    assert.deepEqual(
      links()
        .map((a) => a.textContent.slice(4))
        .sort(),
      [...checked].sort(),
    );
  });
}

test("Alaska keeps the selected route, local dates and passenger types", async (t) => {
  const flights = [
    slice(["LAX", "SEA"], "2027-04-29"),
    slice(["SEA", "LAX"], "2027-05-04"),
  ];
  for (const flight of flights) flight.segments[0].carrier.code = "AS";
  const { url } = await render(t, flights, {
    adults: 2,
    children: 1,
    infantsInLap: 1,
  });
  assert.equal(
    url("Alaska").href,
    "https://www.alaskaair.com/search/results?O=LAX&D=SEA&OD=2027-04-29&DD=2027-05-04&A=2&C=1&L=1&RT=true&locale=en-us",
  );
});

test("a connection stays one slice, even with all airlines enabled", async (t) => {
  const { url } = await render(
    t,
    [
      slice(["LAX", "PDX", "SEA"], "2027-04-29"),
      slice(["SEA", "LAX"], "2027-05-04"),
    ],
    { adults: 1 },
    1,
  );
  checkGoogle(url("Google Flights"), 1, [
    ["LAX", "SEA", "2027-04-29"],
    ["SEA", "LAX", "2027-05-04"],
  ]);
  assert.equal(
    url("Booking.com Flights").searchParams.get("type"),
    "ROUNDTRIP",
  );
  assert.equal(url("Alaska").searchParams.get("D"), "SEA");
  assert.equal(url("Alaska").searchParams.get("RT"), "true");
  assert.equal(url("Emirates").searchParams.get("TID"), "SB");
  assert.equal(
    url("Olympic Air").href,
    "https://www.olympicair.com/en/travel-information/book-a-flight/",
  );
});

test("multi-city limits are inclusive and links never truncate a long trip", async (t) => {
  const points = ["BNE", "CNS", "SYD", "MEL", "ADL", "PER", "DRW", "BNE"];
  const legs = points
    .slice(1)
    .map((dest, i) =>
      virginSlice(
        points[i],
        dest,
        `2027-05-0${i + 1}`,
        "10:00",
        "12:00",
        100 + i,
      ),
    );
  for (const n of [4, 5, 6, 7]) {
    const { url, document } = await render(
      t,
      legs.slice(0, n),
      { adults: 1 },
      1,
    );
    if (n <= 4)
      assert.equal(url("Alaska").searchParams.get("OD4"), "2027-05-04");
    else assert.equal(url("Alaska"), undefined);
    assert.equal(!!url("China Southern"), n <= 5);
    if (n <= 5) {
      checkGoogle(
        url("Google Flights"),
        3,
        legs
          .slice(0, n)
          .map((leg, i) => [
            points[i],
            points[i + 1],
            leg.departure.slice(0, 10),
          ]),
      );
      assert.equal(
        url("Booking.com Flights").searchParams.get("multiStopDates"),
        legs
          .slice(0, n)
          .map((leg) => leg.departure.slice(0, 10))
          .join("|"),
      );
    } else {
      assert.equal(url("Google Flights"), undefined);
      assert.equal(url("Booking.com Flights"), undefined);
    }
    for (const site of ["BudgetAir", "CheapTickets.nl", "Vayama"])
      assert.equal(url(site), undefined, site);
    for (const site of ["eDreams", "Opodo", "Travellink"])
      assert.equal(!!url(site), n <= 4, site);
    for (const site of ["Skyscanner", "Trip.com", "Hop2", "Kayak"])
      assert.equal(!!url(site), n <= 6, site);
    document.defaultView.close();
  }
});
