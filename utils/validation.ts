// validate nic number with computed


export const nicValidation = computed(() => {
  return (value: string) => {
    const nicRegexOld = /^[0-9]{9}[vVxX]$/; // Old NIC format: 9 digits followed by V/v/X/x
    const nicRegexNew = /^[0-9]{12}$/; // New NIC format: 12 digits

    // if value is empty, consider it valid (optional field)
    if (!value) return true;

    return (nicRegexOld.test(value) || nicRegexNew.test(value))
      ? true
      : 'Invalid NIC format.';
  };
});


// validate phone number
export const phoneNumValidation = computed(() => {
  return (value: string) => {
    const phoneRegex = /^(?:\+94|0)?7\d{8}$/; // Sri Lankan mobile numbers

    // if value is empty, consider it valid (optional field)
    if (!value) return true;

    return phoneRegex.test(value)
      ? true
      : 'Invalid phone number format.';
  };
});

// validate email address
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return emailRegex.test(email);
};

// validate date in YYYY-MM-DD format
export const validateDate = (date: string): boolean => {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) {
    return false;
  }
  const parsedDate = new Date(date);
  return !isNaN(parsedDate.getTime());
};