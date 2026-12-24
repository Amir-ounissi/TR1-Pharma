import {redirect} from "next/navigation";

// Temporarily keep old bookmarks useful while the programme awaits validation.
export default function PartnersPage() {
  redirect("/vitrine/officines");
}
