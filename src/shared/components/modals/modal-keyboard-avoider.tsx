import React from "react";
import { ViewProps } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";

/**
 * Moves a sheet's content up out of the keyboard's way. Use it inside a modal:
 * the keyboard library follows the modal's own window on both phones, and,
 * unlike React Native's KeyboardAvoidingView on edge-to-edge Android, leaves
 * no gap at the bottom once the keyboard closes. Give the sheet a max height
 * and a list that can shrink, so it gets shorter rather than going off screen.
 */
const ModalKeyboardAvoider = (props: ViewProps) => (
  <KeyboardAvoidingView behavior="padding" {...props} />
);

export default ModalKeyboardAvoider;
