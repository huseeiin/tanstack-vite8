import { ssr, ssrHydrationKey } from "solid-js/web";
var _tmpl$ = ["<div", ">I'm A!</div>"];
function LayoutAComponent() {
  return ssr(_tmpl$, ssrHydrationKey());
}
export {
  LayoutAComponent as component
};
