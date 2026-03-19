import { ssr, ssrHydrationKey } from "solid-js/web";
var _tmpl$ = ["<div", ">I'm B!</div>"];
function LayoutBComponent() {
  return ssr(_tmpl$, ssrHydrationKey());
}
export {
  LayoutBComponent as component
};
