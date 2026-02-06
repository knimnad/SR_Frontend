import { defineStore } from "pinia";
import { formatMessage } from "../utils/formatMessage";

export const useAlertStore = defineStore("alert", {
  state: () => ({
    alert: false as boolean,
    title: "" as string,
    message: "" as string,
    type: "" as "success" | "info" | "warning" | "error" | "",
    _timer: null as any,    
    defaultTimeoutMs: 3000 as number,
  }),

  actions: {
    _open(
      type: "success" | "info" | "warning" | "error",
      title: string,
      message = "",
      timeoutMs?: number
    ) {
      this.type = type;
      this.title = title;
      this.message = formatMessage(message);

      // clear any previous timer
      if (this._timer) {
        clearTimeout(this._timer);
        this._timer = null;
      }

      // show the alert
      this.alert = true;

      // auto-hide
      const ms = timeoutMs ?? this.defaultTimeoutMs;
      if (ms > 0) {
        this._timer = setTimeout(() => {
          this.alert = false;
          this._timer = null;
        }, ms);
      }
    },

    showSuccessAlert(title: string, message = "", timeoutMs?: number) {
      this._open("success", title, message, timeoutMs);
    },
    showInfoAlert(title: string, message = "", timeoutMs?: number) {
      this._open("info", title, message, timeoutMs);
    },
    showWarningAlert(title: string, message = "", timeoutMs?: number) {
      this._open("warning", title, message, timeoutMs);
    },
    showErrorAlert(title: string, message = "", timeoutMs?: number) {
      this._open("error", title, message, timeoutMs);
    },

    hide() {
      this.alert = false;
      if (this._timer) {
        clearTimeout(this._timer);
        this._timer = null;
      }
    },
  },
});
