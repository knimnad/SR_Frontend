/**
 * Format message for alerts and notifications
 */
export const formatMessage = (message: string | unknown): string => {
  // Handle different message types
  if (typeof message === "string") {
    return message;
  }

  // Handle error objects
  if (message instanceof Error) {
    return message.message;
  }

  // Handle objects with message property
  if (typeof message === "object" && message !== null && "message" in message) {
    return String((message as any).message);
  }

  // Handle arrays
  if (Array.isArray(message)) {
    return message.map((m) => formatMessage(m)).join(", ");
  }

  // Fallback to string conversion
  try {
    return String(message);
  } catch {
    return "An error occurred";
  }
};

/**
 * Format error messages with more context
 */
export const formatErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    // Check for specific error types
    if ("response" in error && typeof (error as any).response === "object") {
      const response = (error as any).response;
      if (response.data?.message) {
        return response.data.message;
      }
      if (response.statusText) {
        return response.statusText;
      }
    }

    return error.message || "An unexpected error occurred";
  }

  return formatMessage(error);
};

/**
 * Format success messages
 */
export const formatSuccessMessage = (
  action: string,
  subject?: string
): string => {
  if (subject) {
    return `${subject} ${action} successfully`;
  }
  return `Operation ${action} successfully`;
};

/**
 * Format validation error messages
 */
export const formatValidationErrors = (errors: Record<string, any>): string => {
  const messages: string[] = [];

  for (const [field, error] of Object.entries(errors)) {
    if (Array.isArray(error)) {
      messages.push(`${field}: ${error.join(", ")}`);
    } else if (typeof error === "string") {
      messages.push(`${field}: ${error}`);
    } else if (error && typeof error === "object" && "message" in error) {
      messages.push(`${field}: ${error.message}`);
    }
  }

  return messages.length > 0 ? messages.join("; ") : "Validation failed";
};

/**
 * Truncate long messages
 */
export const truncateMessage = (
  message: string,
  maxLength: number = 100
): string => {
  if (message.length <= maxLength) {
    return message;
  }
  return message.substring(0, maxLength - 3) + "...";
};

/**
 * Capitalize first letter
 */
export const capitalizeFirst = (str: string): string => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * Format API response messages
 */
export const formatApiMessage = (response: any): string => {
  // Check common API response patterns
  if (response?.data?.message) {
    return response.data.message;
  }

  if (response?.message) {
    return response.message;
  }

  if (response?.error) {
    return formatErrorMessage(response.error);
  }

  if (response?.errors) {
    if (Array.isArray(response.errors)) {
      return response.errors.map((e: any) => formatMessage(e)).join(", ");
    }
    return formatValidationErrors(response.errors);
  }

  return formatMessage(response);
};

// Default export for convenience
export default {
  formatMessage,
  formatErrorMessage,
  formatSuccessMessage,
  formatValidationErrors,
  truncateMessage,
  capitalizeFirst,
  formatApiMessage,
};
