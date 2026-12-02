import type { ThemeConfig } from "@/config/types";
import type { MenuPatch } from "@/menu/types";
import menu from "./menu.json";
import { tokens as mobile } from "./mobile/tokens";
import { tokens as tablet } from "./tablet/tokens";

export const theme: ThemeConfig = {
  id: "sw-vibe-pro",
  label: "SW Vibe Pro",
  chip: "Mobile",
  description: "Mobile screens in the lokkee prototype's design: cream paper, serif titles, glass bars. Pulse menu and colours.",
  menu: menu as MenuPatch,
  mobile: { tokens: mobile },
  tablet: { tokens: tablet },
};
