import { ssr, ssrHydrationKey, escape, createComponent } from "solid-js/web";
import { L as Link } from "./router-DGhlrTq7.js";
import { O as Outlet } from "../server.js";
import "solid-js";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
var _tmpl$ = ["<div", `><div>I'm a nested layout</div><div class="flex gap-2 border-b"><!--$-->`, "<!--/--><!--$-->", "<!--/--></div><div>", "</div></div>"];
function LayoutComponent() {
  return ssr(_tmpl$, ssrHydrationKey(), escape(createComponent(Link, {
    activeProps: {
      class: "font-bold"
    },
    to: "/route-a",
    children: "Go to route A"
  })), escape(createComponent(Link, {
    activeProps: {
      class: "font-bold"
    },
    to: "/route-b",
    children: "Go to route B"
  })), escape(createComponent(Outlet, {})));
}
export {
  LayoutComponent as component
};
