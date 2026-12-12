import { useEffect } from "react";
import type { RefObject } from "react";
import { Keyboard, ScrollView, TextInput } from "react-native";

export function useRevealFocusedInput(
  scrollRef: RefObject<ScrollView | null>,
  scrollOffset: RefObject<number>,
  focusedField: string | null,
) {
  useEffect(() => {
    if (!focusedField) return;

    let active = true;
    let frame: number | undefined;
    const reveal = (keyboardTop: number) => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!active) return;
        const scroll = scrollRef.current;
        const input = TextInput.State.currentlyFocusedInput();
        if (!scroll || !input) return;

        scroll.getNativeScrollRef()?.measureInWindow((_x, scrollY, _width, height) => {
          input.measureInWindow((_inputX, inputY, _inputWidth, inputHeight) => {
            if (!active || TextInput.State.currentlyFocusedInput() !== input) return;
            const visibleBottom = Math.min(scrollY + height, keyboardTop);
            const overlap = inputY + inputHeight + 16 - visibleBottom;
            if (overlap > 0) {
              scroll.scrollTo({ y: Math.max(0, scrollOffset.current) + overlap, animated: true });
            }
          });
        });
      });
    };

    const subscription = Keyboard.addListener("keyboardDidShow", ({ endCoordinates }) => {
      reveal(endCoordinates.screenY);
    });
    const keyboard = Keyboard.metrics();
    if (keyboard) reveal(keyboard.screenY);

    return () => {
      active = false;
      subscription.remove();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [focusedField, scrollRef, scrollOffset]);
}
