import { useEffect, useRef } from "react";
import { getIn, useFormikContext } from "formik";
import {
  getFirstErrorEntry,
  showValidationErrorAlert,
} from "@/validations/global.validation";
import { cn } from "@/lib/utils";

/**
 * Watches Formik submit attempts. When validation fails on submit,
 * scrolls to the first invalid field and displays a Swal alert.
 */
export const FormValidationObserver = ({ onValidationError }) => {
  const { isSubmitting, submitCount, errors } = useFormikContext();
  const wasSubmittingRef = useRef(false);
  const lastHandledSubmitCountRef = useRef(0);

  useEffect(() => {
    const justFinishedSubmit = wasSubmittingRef.current && !isSubmitting;
    wasSubmittingRef.current = isSubmitting;

    if (!justFinishedSubmit) return;
    if (submitCount <= lastHandledSubmitCountRef.current) return;

    const firstError = getFirstErrorEntry(errors);
    if (!firstError) return;

    lastHandledSubmitCountRef.current = submitCount;
    const [fieldName, message] = firstError;

    if (typeof onValidationError === "function") {
      onValidationError(errors, firstError);
    }

    showValidationErrorAlert(message, fieldName);
  }, [isSubmitting, submitCount, errors, onValidationError]);

  return null;
};

/**
 * Hook returning Formik validation state for a field name.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const useFieldError = (name) => {
  const { errors, touched, submitCount } = useFormikContext();
  if (!name) {
    return { error: undefined, showError: false, errorClass: "" };
  }

  const error = getIn(errors, name);
  const isTouched = Boolean(getIn(touched, name));
  const showError = Boolean((isTouched || submitCount > 0) && typeof error === "string" && error);

  return {
    error: showError ? error : undefined,
    showError,
    errorClass: showError
      ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500"
      : "",
  };
};

/**
 * Inline field error message bound to Formik context.
 */
export const FieldError = ({ name, className }) => {
  const { error, showError } = useFieldError(name);
  if (!showError) return null;

  return (
    <p
      role="alert"
      className={cn("mt-1 text-xs font-medium text-red-600", className)}
    >
      {error}
    </p>
  );
};
