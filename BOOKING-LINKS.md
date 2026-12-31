# Booking link audit

Reviewed 2026-12-31 against the Matrix 5 sidebar. The tables group regional editions that share a URL builder. Public search examples and official documentation are linked where available. A sample HTTPS request used synthetic JFK–LHR data on the primary hosts, directly, without the affiliate redirect. This checks DNS, certificates, redirects and HTTP responses. A returned page can still need a live session, reject a fare or ignore parameters. Regional editions and purchases were not verified individually.

## Route searches

These links start a new search. Check the airports, dates, flight numbers, passenger ages, cabin and total price before purchasing. The selected Matrix fare may be unavailable.

| Site | URL and limitations |
| --- | --- |
| [Trip.com](https://geckoapi.com.br/en/docs/trip-com-plp/) | `/flights/showfarefirst` with `dcity`, `acity`, local dates, `ow` or `rt`, cabin, adult/child/infant counts and currency. [Return example](https://www.koreatimes.net/CMHome/CMItem/53039). The site may interpret an airport as a city. No separate infant seat. HTTP 432 on the sample. |
| [Booking.com Flights](https://apify.com/jdtpnjtp/booking-flights-scraper/input-schema) | `/flights/AAA.AIRPORT-BBB.AIRPORT/` with departure, optional return, trip type, cabin and passengers. HTTP 202. Check child ages. No separate infant seat. |
| [Google Flights](https://proxyfield.io/scrapers/google-flights) | `/travel/flights?q=…` uses a plain-language itinerary and currency. HTTP 200. Google interprets the text and may drop filters. |
| [Southwest](https://browse.sh/skills/southwest.com/search-flights-jl329m) | `/air/booking/select.html` with airports, dates, trip type and adult count. Adult-only itineraries. |
| [LATAM](https://legado.corenpr.gov.br/portal/images/stories/projeto_NEP__1___3_.pdf#page=43) | Replaced the old LAN CGI with the regional flight offers page. The published example is Brazilian. Other locales and cabin codes are best effort. No separate infant seat. |
| [KAYAK](https://www.browserless.io/skills/kayak.com/find-filtered-kayak-flights) and [Momondo](https://apify.com/muhammadafzal/momondo-flight-prices-scraper) | `/flights/` and `/flight-search/` use a single airport pair for returns, explicit pairs for multi-city, and the adjusted passenger count and child ages. Both returned CAPTCHA pages. |
| [Skyscanner](https://developers.skyscanner.net/docs/referrals/flights-parameters) | [Public search path](https://apify.com/nextgensda/skyscanner-flights) with short dates for one-way and return. Retained `/transport/d/` for multi-city. Up to six legs. Child ages 2–17 use pipes. Omitted with infants. CAPTCHA on the sample. |
| [Expedia](https://browser-use.com/skills/expedia), [CheapTickets](https://www.cheaptickets.com/Flights), Hotwire, [Orbitz](https://www.orbitz.com/Flights), [Travelocity](https://www.travelocity.com/Flights) and [Wotif](https://www.wotif.com/Flights) | [Consumer search examples](https://apify.com/delectable_incubator/expedia-com-flights-scraper-low-cost) use `/Flights-Search` with numbered legs. The secondary adult-only link preserves the legacy `/Flight-Search-Details` flight numbers. HTTP 429. Regional dates, child syntax and multi-city handling need browser confirmation. [Expedia's documented white-label product](https://developers.expediagroup.com/white-label-travel-platform/traffic-growth/deeplinking/flight-deeplinks) uses a different endpoint. |

The first five rows are offered for one-way and exact reverse round trips only. A different return airport counts as multi-city. Connections use the endpoints of the whole slice. KAYAK, Momondo and Skyscanner also offer segment searches when the result has connections.

## Airlines and agencies with existing handoffs

The following URLs remain best effort. No current public contract was found for these partner or checkout parameters. An HTTP error on a synthetic itinerary alone does not establish retirement.

| Provider | Findings and action |
| --- | --- |
| [American](https://www.aa.com/booking/search/find-flights) | Removed the unresolved i11l-services host. Consolidated regional choices under `/goto/metasearch` (403). |
| [Air Canada](https://www.aircanada.com/ca/en/aco/home.html) | RedirectionServlet returned 403. Promo codes now use a URL parameter and DOM controls. |
| [Air France](https://wwws.airfrance.us/), [KLM](https://www.klm.com/) | Retained exchange and metasearch routes after HTTP/2 errors. Corrected KLM afternoon times and Matrix fare codes. |
| [Alaska](https://www.alaskaair.com/search/) | Shopping start reached the cart, which rejected the synthetic trip (500). |
| [British Airways](https://www.britishairways.com/) | `/travel/fx/public/en_US` returned 200. Fixed missing language, 24-hour times and hardcoded price. |
| [Delta](https://www.delta.com/flightsearch), [Virgin Atlantic](https://www.virginatlantic.com/) | Delta returned 444. Virgin redirected to an error page, so an alternate booking form is included. |
| [Emirates](https://www.emirates.com/english/book/), [Qantas](https://www.qantas.com/en-us/book), [Turkish](https://www.turkishairlines.com/) | HTTP/2 errors on sessionhandler, tripflow and availability-multicity. |
| [Iberia](https://www.iberia.com/), [Qatar Airways](https://www.qatarairways.com/) | HTTPS partnerLink and showBooking returned 403. |
| [Lufthansa](https://www.lufthansa.com/gb/en/flight-search?adults=1&destination=MUC&origin=LHR&outboundDate=2026-12-28&returnDate=2026-12-28), [SWISS](https://www.swiss.com/xx/en/book-and-manage/flights.html), [Austrian](https://www.austrian.com/us/en/flightbooking), [Brussels Airlines](https://www.brusselsairlines.com/us/en/book-a-flight/flight-search) | Shop availability returned 403. Added Lufthansa's adult route/date form as a secondary link. |
| [Olympic Air](https://www.olympicair.com/) | A3Responsive booking returned 200. |
| [Agoda](https://www.agoda.com/), [BudgetAir](https://www.budgetair.nl/), [Vayama](https://www.vayama.ie/flights) | Details and checkout returned 200. Encoded fare bases. Fixed swapped Travix country and currency. |
| [CheapOair](https://www.cheapoair.com/), [OneTravel](https://www.onetravel.com/) | Upgraded default.aspx links to HTTPS. Both returned 403. |
| [eDreams](https://www.edreams.com/), [Opodo](https://www.opodo.com/), [Travellink](https://www.travellink.com/travel/flights/) | Shared travel deep link returned 403, 200 and 200 respectively. |
| [FlightHub](https://www.flighthub.com/), [JustFly](https://www.justfly.com/flights), [Priceline](https://www.priceline.com/?tab=flights) | Checkout and price-key URLs returned 403. |
| [Gotogate](https://www.gotogate.com/), [Hop2](https://hop2.com/) | Reached result paths (200). [Ovago](https://ovago.com/) and [Wowfare](https://wowfare.com/) share the Hop2 builder. |
| [Jetcost](https://us.jetcost.com/), [Tripadvisor](https://www.tripadvisor.com/Flights) | Both returned 403. Retained search paths. |

## Retired shortcuts and manual entry

- Alitalia redirected to [ITA Airways](https://www.ita-airways.com/us/en/book-and-prepare/book-flights). The old China Southern host failed DNS and Etihad redirected to its homepage. These three airlines now show the itinerary beside the official form, including [China Southern](https://www.csair.com/en/) and [Etihad](https://www.etihad.com/en-us/book).
- Removed the UIA entry that opened Iberia. [UIA suspended flights](https://zbordirect.com/en/airlines/uia).
- [Ebookers UK](https://www.ebookers.com/ebookers-uk-ending) and [MrJet](https://sv.hotels.com/lp/b/mrjet-ending) redirected to closure pages. The Hotels.com flight host failed DNS. Removed those shortcuts.
- Removed the eDestinos/eSky gateway after certificate and DNS failures. The [eSky partner form](https://eskypl.github.io/qsf-examples/flights/) requires a partner ID. The lucky2go shortcut redirected to its homepage.

## Rechecking a change

Run `npm test` to build the userscript and render synthetic results offline. For live checks, open a Matrix result, compare the link destination and final page, then change passengers and cabin and repeat. Check the fare before proceeding to payment. A provider may require a browser session or a supported point of sale.
