// static/js/tailwind_config.js
tailwind.config = {
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "background": "#f8f9ff", "secondary-fixed": "#dae2fd", "outline": "#6c7b6a", "on-secondary": "#ffffff",
        "on-primary-fixed": "#002108", "tertiary": "#006398", "on-tertiary-container": "#00456b",
        "surface-container-low": "#eff4ff", "inverse-surface": "#213145", "primary": "#006e2a",
        "inverse-on-surface": "#eaf1ff", "primary-fixed": "#69ff87", "secondary-container": "#dae2fd",
        "primary-fixed-dim": "#3ce36a", "on-surface": "#0b1c30", "on-error-container": "#93000a",
        "secondary": "#565e74", "on-error": "#ffffff", "surface": "#f8f9ff", "surface-variant": "#d3e4fe",
        "surface-tint": "#006e2a", "secondary-fixed-dim": "#bec6e0", "inverse-primary": "#3ce36a",
        "error-container": "#ffdad6", "error": "#ba1a1a", "on-primary-fixed-variant": "#00531e",
        "tertiary-fixed-dim": "#93ccff", "on-background": "#0b1c30", "tertiary-fixed": "#cce5ff",
        "surface-container": "#e5eeff", "tertiary-container": "#57b5fb", "on-secondary-fixed-variant": "#3f465c",
        "on-tertiary": "#ffffff", "outline-variant": "#bbcbb8", "on-surface-variant": "#3c4a3c",
        "surface-bright": "#f8f9ff", "on-tertiary-fixed-variant": "#004b73", "primary-container": "#00c853",
        "surface-container-highest": "#d3e4fe", "on-tertiary-fixed": "#001d31", "on-primary-container": "#004c1b",
        "on-secondary-container": "#5c647a", "on-primary": "#ffffff", "surface-container-lowest": "#ffffff",
        "surface-container-high": "#dce9ff", "on-secondary-fixed": "#131b2e", "surface-dim": "#cbdbf5"
      },
      borderRadius: { "DEFAULT": "0.25rem", "lg": "0.5rem", "xl": "0.75rem", "full": "9999px" },
      spacing: {
        "margin": "1.5rem", "gutter-lg": "1.5rem", "space-md": "1rem", "gutter": "1.25rem",
        "space-xl": "1.5rem", "margin-mobile": "1rem", "space-2xl": "2rem", "space-sm": "0.75rem",
        "space-2xs": "0.25rem", "space-lg": "1.25rem", "space-xs": "0.5rem"
      },
      fontFamily: {
        "label-sm": ["Plus Jakarta Sans"], "body-md": ["Plus Jakarta Sans"], "label-md": ["Plus Jakarta Sans"],
        "body-lg": ["Plus Jakarta Sans"], "label-lg": ["Plus Jakarta Sans"], "body-sm": ["Plus Jakarta Sans"],
        "display-lg": ["Plus Jakarta Sans"], "headline-lg": ["Plus Jakarta Sans"], "headline-md": ["Plus Jakarta Sans"],
        "headline-sm": ["Plus Jakarta Sans"]
      },
      fontSize: {
        "label-sm": ["10px", { "lineHeight": "14px", "letterSpacing": "0.05em", "fontWeight": "700" }],
        "body-md": ["13px", { "lineHeight": "18px", "fontWeight": "400" }],
        "label-md": ["12px", { "lineHeight": "16px", "letterSpacing": "0.02em", "fontWeight": "600" }],
        "body-lg": ["15px", { "lineHeight": "22px", "fontWeight": "500" }],
        "label-lg": ["14px", { "lineHeight": "18px", "fontWeight": "600" }],
        "body-sm": ["12px", { "lineHeight": "16px", "fontWeight": "400" }],
        "display-lg": ["32px", { "lineHeight": "40px", "letterSpacing": "-0.03em", "fontWeight": "800" }],
        "headline-lg": ["24px", { "lineHeight": "32px", "letterSpacing": "-0.02em", "fontWeight": "700" }],
        "headline-md": ["18px", { "lineHeight": "26px", "letterSpacing": "-0.01em", "fontWeight": "700" }],
        "headline-sm": ["15px", { "lineHeight": "22px", "letterSpacing": "0em", "fontWeight": "700" }]
      }
    }
  }
};