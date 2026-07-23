import React, { useState } from 'react';
import { LayoutAnimation, StyleSheet, TouchableOpacity, View } from 'react-native';

interface CollapsibleProps {
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

interface CollapsibleTriggerProps {
  children: React.ReactNode;
  asChild?: boolean;
}

interface CollapsibleContentProps {
  children: React.ReactNode;
}

const CollapsibleContext = React.createContext<{
  open: boolean;
  toggle: () => void;
}>({
  open: false,
  toggle: () => { },
});

export function Collapsible({ children, open: controlledOpen, onOpenChange }: CollapsibleProps) {
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (isControlled) {
      onOpenChange?.(!open);
    } else {
      setInternalOpen(!open);
    }
  };

  return (
    <CollapsibleContext.Provider value={{ open, toggle }}>
      <View>{children}</View>
    </CollapsibleContext.Provider>
  );
}

export function CollapsibleTrigger({ children, asChild }: CollapsibleTriggerProps) {
  const { toggle } = React.useContext(CollapsibleContext);

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onPress: toggle,
    });
  }

  return (
    <TouchableOpacity onPress={toggle} activeOpacity={0.7}>
      {children}
    </TouchableOpacity>
  );
}

export function CollapsibleContent({ children }: CollapsibleContentProps) {
  const { open } = React.useContext(CollapsibleContext);

  if (!open) return null;

  return <View>{children}</View>;
}

const styles = StyleSheet.create({
  // Add any default styles if needed
});
