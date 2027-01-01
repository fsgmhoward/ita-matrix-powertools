import domChef from "dom-chef";
import { currentItin } from "../parse/itin";
import { isoDate } from "../search";

import mptUserSettings from "../settings/userSettings";
import classSettings from "../settings/itaSettings";

import { findtargets, findtarget } from "../utils";
import { unsafeHTML } from "../../unsafe-policy";

// dom-chef produces DOM nodes and accepts HTML attributes in JSX.
const React = domChef;
declare namespace React.JSX {
  type Element = Node;
  interface IntrinsicElements {
    [tag: string]: {
      class?: string;
      id?: string;
      href?: string;
      target?: string;
      src?: string;
      style?: Partial<CSSStyleDeclaration>;
      onClick?: (event: MouseEvent) => void;
    };
  }
}

export type Link = {
  url: string;
  title: string;
  img?: string;
  desc?: string;
  extra?: string;
  controls?: () => Node;
};
const links: { [key: string]: (() => Link)[] } = {};

require("../links");

/**
 * Registers a link
 */
export function registerLink(type: string, factory: (typeof links)[0][0]) {
  if (!links[type]) links[type] = [];
  links[type].push(factory);
}

export function printLinksContainer() {
  // do nothing if editor mode is active
  if (findtargets("editoritem").length > 0) {
    return;
  }

  // empty outputcontainer
  const div = getSidebarContainer();
  if (!div) return;
  div.innerHTML = unsafeHTML("");

  //  S&D powertool items
  const elems = findtargets("powertoolsitem");
  for (let i = elems.length - 1; i >= 1; i--) {
    elems[i].parentElement.removeChild(elems[i]);
  }

  // Keep a single reference visible when providers return ranked results.
  if (currentItin.itin?.length) {
    const reference = (
      <li
        class="powertoolsitem"
        style={{ listStyle: "none", marginLeft: "-20px", marginBottom: "10px" }}
      >
        <strong>Match these flights</strong>
        {currentItin.itin.flatMap((leg) =>
          leg.seg.map((seg) => (
            <div>
              {isoDate(seg.dep)} · {seg.orig}–{seg.dest}
              <br />
              <strong>
                {seg.carrier}
                {seg.fnr}
              </strong>{" "}
              · {seg.dep.time24}–{seg.arr.time24}
              {seg.bookingclass && ` (${seg.bookingclass})`}
              {seg.farebase && ` · ${seg.farebase}`}
            </div>
          )),
        )}
        <div>Check airport codes. Results may include nearby airports.</div>
      </li>
    );
    div.appendChild(reference);
  }

  let hasVisibleGroup = false;
  Object.keys(links).forEach((group) => {
    const groupLinks = links[group]
      .map((factory) => {
        try {
          return factory();
        } catch (error) {
          console.warn(
            "Powertools could not build a booking link",
            factory.name,
            error,
          );
        }
      })
      .filter(Boolean)
      .sort((a, b) => {
        return a.title.localeCompare(b.title);
      });
    if (!groupLinks.length) return;
    if (hasVisibleGroup) printSeparator();
    hasVisibleGroup = true;
    groupLinks.forEach((link) => {
      if (link.img) {
        printImage(link);
      } else {
        printUrlInline(link);
      }
    });
  });
}

// Inline Stuff
function printUrlInline(link: Link) {
  const item = <li class="powertoolsitem">{printLink(link)}</li>;
  const container = getSidebarContainer();
  container && container.appendChild(item);
}

export function printImage(link: Link) {
  const container = getSidebarContainer();

  let item = (
    <img
      src={link.img}
      style={{ marginTop: "10px" }}
      class={!link.url ? "powertoolsitem" : ""}
    />
  );
  if (link.url) {
    item = (
      <a href={link.url} target="_blank" class="powertoolsitem">
        {item}
      </a>
    );
  }

  if (mptUserSettings.enableIMGautoload == 1) {
    container && container.appendChild(item);
  } else {
    const id = Math.random().toString();
    container &&
      container.appendChild(
        <div
          id={id}
          class="powertoolsitem powertoolsimage"
          onClick={(event) => {
            (event.currentTarget as HTMLElement).replaceWith(item);
          }}
        >
          <span>{link.title}</span>
        </div>,
      );
  }
}

export function getSidebarContainer() {
  return (
    document.getElementById("powertoolslinkcontainer") ||
    createUrlContainerInline()
  );
}

function createUrlContainerInline() {
  const target = findtarget(classSettings.resultpage.mcDiv, 1);
  if (!target) return;

  const matCard = (
    <mat-card class="mat-mdc-card mdc-card mat-elevation-z8 powertoolslinkinlinecontainer">
      <mat-card-content class="mat-mdc-card-content">
        <h2 class={classSettings.resultpage.mcHeader}>Powertools</h2>
        <ul id="powertoolslinkcontainer" style={{ paddingLeft: "20px" }}></ul>
      </mat-card-content>
    </mat-card>
  );
  target.prepend(matCard);
  return document.getElementById("powertoolslinkcontainer");
}

function printLink(link: Link) {
  const extra = document.createElement("div");
  link.extra && extra.insertAdjacentHTML("beforeend", unsafeHTML(link.extra));
  return (
    <div>
      <label style={{ fontSize: `${Number(mptUserSettings.linkFontsize)}%` }}>
        <a
          href={link.url}
          target="_blank"
          onClick={(e) => {
            const anchor = e.currentTarget as HTMLAnchorElement;
            // Fragment-based searches need the hash to reach the site's router.
            if (
              mptUserSettings.enableAffiliates !== 0 &&
              !anchor.hash.startsWith("#/results/")
            ) {
              e.preventDefault();
              window.open(
                `https://go.skimresources.com/?id=${
                  !!location.hostname.match(/^old/i)
                    ? "122783X1686784"
                    : "122783X1611548"
                }&url=${encodeURIComponent(
                  anchor.href,
                )}&sref=${encodeURIComponent(window.location.href)}`,
                anchor.target,
              );
              return false;
            }
            return true;
          }}
        >
          Use {link.title}
        </a>
      </label>
      {extra?.childNodes && Array.from(extra.childNodes)}
      {link.controls?.()}
      {link.desc && (
        <>
          <br />
          <label
            style={{
              fontSize: `${Number(mptUserSettings.linkFontsize) - 15}%`,
            }}
          >
            {link.desc}
          </label>
        </>
      )}
    </div>
  );
}

function printSeparator() {
  const container = getSidebarContainer();
  container && container.appendChild(<hr class="powertoolsitem" />);
}
