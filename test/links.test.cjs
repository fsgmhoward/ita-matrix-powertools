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

async function render(t, slices, pax, showAllAirlines = 0) {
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
    JSON.stringify({ showAllAirlines, enableAffiliates: 0 }),
  );
  window.navigator.clipboard = {
    writeText() {
      throw Error("Unexpected clipboard write");
    },
  };
  const bookingInfos = slices.flatMap((s) =>
    s.segments.map((seg) => ({
      segment: { origin: seg.origin.code, destination: seg.destination.code },
      bookingCode: "J",
    })),
  );
  const details = {
    displayTotal: "USD1,500.50",
    passengerCount: Object.values(pax).reduce((a, b) => a + b, 0),
    itinerary: { slices, distance: { value: 3000 } },
    pricings: [{ ext: { pax } }],
    tickets: [
      { pricings: [{ fares: [{ carrier: "AA", code: "J+X", bookingInfos }] }] },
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
  assert.ok(links().length > 15);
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
  assert.equal(url("BudgetAir").searchParams.get("PointOfSaleCountry"), "NL");
  assert.equal(url("BudgetAir").searchParams.get("FareBasis1"), "J+X");
  assert.equal(url("Southwest").searchParams.get("adultPassengersCount"), "2");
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
  assert.equal(url("Trip.com").searchParams.get("rdate"), "2028-01-08");
  assert.equal(url("Trip.com").searchParams.get("babyqty"), "1");
  assert.equal(url("Trip.com").searchParams.get("childqty"), "1");
  const booking = url("Booking.com Flights");
  assert.equal(booking.pathname, "/flights/JFK.AIRPORT-LHR.AIRPORT/");
  assert.equal(booking.searchParams.get("return"), "2028-01-08");
  assert.match(
    url("Google Flights").searchParams.get("q"),
    /JFK to LHR on 2027-12-31 returning 2028-01-08/,
  );
  assert.equal(url("Skyscanner"), undefined);
  document.querySelector("#numInfantsLap").value = "0";
  document.querySelector("#child1age").value = "7";
  document.querySelector("#child2age").value = "16";
  document.querySelector("#mtpConfirmPax").click();
  assert.equal(
    url("Skyscanner").pathname,
    "/transport/flights/jfk/lhr/271231/280108/",
  );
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
  const { url } = await render(t, [out, slice(["CDG", "JFK"], "2028-01-08")], {
    adults: 1,
  });
  for (const name of ["Trip.com", "Booking.com Flights", "Google Flights"])
    assert.equal(url(name), undefined);
  assert.match(
    url("Skyscanner").pathname,
    /\/d\/jfk\/2027-12-31\/lhr\/cdg\/2028-01-08\/jfk/,
  );
  assert.match(url("Expedia").searchParams.get("leg2"), /from:CDG,to:JFK/);
});

test("connections preserve slice endpoints and the inclusive passenger limit", async (t) => {
  const { url, links } = await render(
    t,
    [slice(["JFK", "BOS", "LHR"], "2027-12-31")],
    { adults: 9 },
  );
  assert.equal(url("Trip.com").searchParams.get("acity"), "lhr");
  assert.equal(url("Trip.com").searchParams.get("quantity"), "9");
  assert.equal(links().filter((a) => a.textContent === "Use Kayak").length, 2);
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
