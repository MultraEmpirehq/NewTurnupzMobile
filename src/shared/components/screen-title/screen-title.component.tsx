import TextComponent from "@/shared/components/text/text.component";

/**
 * A tab's big title. It takes the room the header's buttons leave and, with
 * the phone's text size turned up, shrinks to fit there instead of running
 * into them.
 */
const ScreenTitle = ({ children }: { children: string }) => (
  <TextComponent
    className="flex-1 text-[26px] font-extrabold text-zinc-950"
    numberOfLines={1}
    adjustsFontSizeToFit
    accessibilityRole="header"
  >
    {children}
  </TextComponent>
);

export default ScreenTitle;
