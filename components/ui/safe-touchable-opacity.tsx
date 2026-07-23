import React, { useRef } from 'react';
import { TouchableOpacity, TouchableOpacityProps } from 'react-native';

interface SafeTouchableOpacityProps extends TouchableOpacityProps {
  debounceTime?: number;
}

export const SafeTouchableOpacity: React.FC<SafeTouchableOpacityProps> = ({ 
  onPress, 
  debounceTime = 1000, 
  children, 
  ...props 
}) => {
  const lastPress = useRef(0);

  const handlePress = (e: any) => {
    const now = Date.now();
    if (now - lastPress.current > debounceTime) {
      lastPress.current = now;
      if (onPress) onPress(e);
    }
  };

  return (
    <TouchableOpacity onPress={handlePress} {...props}>
      {children}
    </TouchableOpacity>
  );
};
