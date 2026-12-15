/**
 * How each component should be used: when to reach for it, when not (and what
 * to use instead), and its rules, each with the guideline it comes from.
 * Researched per component against Material Design 3, Apple's Human Interface
 * Guidelines, Nielsen Norman Group and WCAG 2.2 (December 2026). A rule an
 * automated check already enforces names that check (`checkedBy`).
 *
 * Shown on each component's docs page and in the skill (reference/usage.md);
 * tests/guidance.test.ts keeps every page covered and every link valid.
 */

export type UsageRule = {
  kind: 'do' | 'dont';
  /** One imperative sentence. */
  text: string;
  /** The guideline it comes from. */
  source: string;
  /** The automated rule that checks it, when one does (src/rules/catalogue.ts). */
  checkedBy?: string;
};

export type ComponentGuidance = {
  /** What it is for. */
  use: string;
  /** When not to use it. */
  avoid: string;
  /** What to use instead, and when. */
  instead: readonly { component: string; when: string }[];
  rules: readonly UsageRule[];
};

/** Keyed by the component's docs page id (COMPONENT_DOCS). */
export const COMPONENT_GUIDANCE: Readonly<Record<string, ComponentGuidance>> = {
  "zoom": {
    "use": "Use ZoomView for one drawing that is wider than the screen and only makes sense whole, such as a map, a floor plan or a graph.",
    "avoid": "Do not use it for text, forms or lists, which should reflow to the screen width instead of being zoomed.",
    "instead": [
      {
        "component": "DataTable",
        "when": "the content is rows and columns of values"
      },
      {
        "component": "Carousel",
        "when": "the content is a set of separate pictures or cards"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep ZoomView for content that needs two dimensions (map, diagram, plan); let everything around it reflow at 320 px wide.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/reflow.html"
      },
      {
        "kind": "dont",
        "text": "Do not put a wide drawing in a sideways scroller; wrap it in ZoomView so it opens fitted to the width.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/reflow.html",
        "checkedBy": "pan-zoom"
      },
      {
        "kind": "do",
        "text": "Keep the zoom in and zoom out buttons visible: a pinch must always have a one-tap equivalent.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html"
      },
      {
        "kind": "do",
        "text": "Set `label` to the thing shown (\"the floor plan\"), because it names every zoom button for screen readers.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/icons"
      },
      {
        "kind": "dont",
        "text": "Do not make panning the only way to reach information: repeat key facts from the drawing as text below it.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html"
      },
      {
        "kind": "do",
        "text": "Draw text inside the content at body size for its own width, so it is readable after one or two zoom steps, not only at `maxScale`.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html"
      }
    ]
  },
  "surface": {
    "use": "Use Card to group a few short, related pieces of content about one thing so they read as a unit.",
    "avoid": "Do not wrap every row of a uniform list in its own card, or use cards for items people need to scan or compare.",
    "instead": [
      {
        "component": "ListGroup",
        "when": "the items are alike and people scan or compare them"
      },
      {
        "component": "Banner",
        "when": "the block is a message about the state of the screen"
      },
      {
        "component": "StatTile",
        "when": "the block is one number with its label"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Give each Card one subject: a few short, related pieces that summarise it, with the full detail on the screen it opens.",
        "source": "https://www.nngroup.com/articles/cards-component/"
      },
      {
        "kind": "dont",
        "text": "Do not use a grid of cards for items people search or compare; use `list` rows so each field sits in the same place.",
        "source": "https://www.nngroup.com/articles/cards-component/"
      },
      {
        "kind": "do",
        "text": "When the whole card opens something, set `onPress` on the Card and an `accessibilityLabel` that names the destination.",
        "source": "https://www.nngroup.com/articles/cards-component/",
        "checkedBy": "a11y-name"
      },
      {
        "kind": "dont",
        "text": "Do not put a Button or other control inside a Card that has `onPress`; make the card plain and give it one explicit button.",
        "source": "https://www.nngroup.com/articles/cards-component/",
        "checkedBy": "nested-pressable"
      },
      {
        "kind": "dont",
        "text": "Do not rely on `status` alone: the outline is colour only, so say the state in text inside the card too.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      }
    ]
  },
  "button": {
    "use": "Use Button for an action that happens now on this screen, such as save, start, send or delete.",
    "avoid": "Do not use a button to move to another page or to switch a setting on and off.",
    "instead": [
      {
        "component": "Link",
        "when": "the control only goes to another page or site"
      },
      {
        "component": "IconButton",
        "when": "the action is a familiar icon in a bar or a row"
      },
      {
        "component": "Switch",
        "when": "the control turns a setting on or off"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use one `kind=\"primary\"` button per screen, sheet or dialog, for the action most people will take.",
        "source": "https://design-system.service.gov.uk/components/button/",
        "checkedBy": "one-primary"
      },
      {
        "kind": "do",
        "text": "Start `label` with a verb and name the outcome in a few words: \"Save changes\", \"Delete plant\", not \"OK\" or \"Submit\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/buttons",
        "checkedBy": "use-button-label"
      },
      {
        "kind": "dont",
        "text": "Do not make a destructive action the primary button; use `kind=\"danger\"` after a confirm step and name what is lost.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/buttons"
      },
      {
        "kind": "do",
        "text": "Show the preferred choice with `kind`, not size: give buttons in one row the same width and height.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/buttons"
      },
      {
        "kind": "dont",
        "text": "Avoid `disabled` where you can; leave the button active and explain what is missing when it is pressed.",
        "source": "https://design-system.service.gov.uk/components/button/"
      },
      {
        "kind": "do",
        "text": "Return a promise from `onPress` for anything slow, so the button shows it is working and cannot run twice.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/buttons"
      }
    ]
  },
  "icon-tile": {
    "use": "Use IconTile as the picture at the start of a row or shortcut, IconButton for a familiar action shown as an icon, and Icon for a bare glyph beside text.",
    "avoid": "Do not use an icon alone for an action or idea that people would not recognise without words.",
    "instead": [
      {
        "component": "Button",
        "when": "the action needs words to be understood"
      },
      {
        "component": "Avatar",
        "when": "the picture stands for a person"
      },
      {
        "component": "IconToggle",
        "when": "the icon switches something on and off"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Pair every IconTile with visible text next to it; the tile is decorative and is never read out.",
        "source": "https://www.nngroup.com/articles/icon-usability/"
      },
      {
        "kind": "do",
        "text": "Use IconButton alone only for icons most people know (search, close, back, share, more); otherwise use a Button with a `label`.",
        "source": "https://www.nngroup.com/articles/icon-usability/"
      },
      {
        "kind": "do",
        "text": "Write IconButton `label` as the action it performs (\"Close\", \"Add workout\"), not the picture (\"Cross\", \"Plus\").",
        "source": "https://developer.apple.com/design/human-interface-guidelines/icons"
      },
      {
        "kind": "dont",
        "text": "Do not use one icon for two meanings, or two icons for one meaning, anywhere in the app.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/icons"
      },
      {
        "kind": "dont",
        "text": "Do not mix tile sizes or tones in one list: every leading tile in a group has the same size and `tone`.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/icons"
      },
      {
        "kind": "dont",
        "text": "Do not show state with icon colour alone; with `selected`, also pass a `selectedIcon` or keep the filled shape.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      }
    ]
  },
  "chip": {
    "use": "Use Chip for short filters and quick choices that sit side by side and change what the screen shows.",
    "avoid": "Do not use a chip for a setting, for the main action of a screen, or as a link to another page.",
    "instead": [
      {
        "component": "Switch",
        "when": "the choice is a setting that turns on or off"
      },
      {
        "component": "Segmented",
        "when": "there are 2 to 5 options and exactly one is always chosen"
      },
      {
        "component": "Badge",
        "when": "the label only shows a status and cannot be pressed"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep `label` to one or two words, under 20 characters, on one line; never let a chip wrap.",
        "source": "https://carbondesignsystem.com/components/tag/usage/",
        "checkedBy": "use-chip-label"
      },
      {
        "kind": "dont",
        "text": "Do not use a chip to open another page; a chip selects, filters or removes, and does one of those only.",
        "source": "https://carbondesignsystem.com/components/tag/usage/"
      },
      {
        "kind": "dont",
        "text": "Do not show more than 8 chips for one choice; past that use a list of Checkbox rows or a Select.",
        "source": "https://carbondesignsystem.com/components/tag/usage/",
        "checkedBy": "chip-wall"
      },
      {
        "kind": "dont",
        "text": "Do not use a Chip for a setting such as \"Notifications\"; a setting is a Switch or a Checkbox.",
        "source": "https://www.nngroup.com/articles/toggle-switch-guidelines/",
        "checkedBy": "settings-switch"
      },
      {
        "kind": "do",
        "text": "Set `active` on every chosen chip so the choice is announced as selected, not only shown by colour.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      },
      {
        "kind": "do",
        "text": "Order chips in a way people can predict (most used first, or alphabetical) and keep that order when one is selected.",
        "source": "https://design-system.service.gov.uk/components/checkboxes/"
      }
    ]
  },
  "text": {
    "use": "Use Txt for every piece of text, and pick the `variant` by the job the text does: title, body, label, caption, number.",
    "avoid": "Do not pick a variant for its size, set sizes or weights in `style`, or use text styled to look like a button or link.",
    "instead": [
      {
        "component": "Link",
        "when": "the words can be pressed to go somewhere"
      },
      {
        "component": "SectionHeader",
        "when": "the text is the heading of a group"
      },
      {
        "component": "Price",
        "when": "the text is an amount of money"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use `variant` to show hierarchy; do not override size or weight in `style`, so the order holds at every text size.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/typography",
        "checkedBy": "no-literals"
      },
      {
        "kind": "do",
        "text": "Let text wrap; use `numberOfLines` only where the full text can be read on the screen the row opens.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/typography",
        "checkedBy": "truncated"
      },
      {
        "kind": "dont",
        "text": "Do not fix a height or width around text; it must grow to 200% text size without being clipped or cut off.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html",
        "checkedBy": "no-font-scale-lock"
      },
      {
        "kind": "dont",
        "text": "Do not use `caption` or `micro` for anything people must read to complete a task; body text is the default.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/typography"
      },
      {
        "kind": "dont",
        "text": "Do not pass `color` to carry meaning by itself (red for an error); add words or an icon that say the same.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      },
      {
        "kind": "dont",
        "text": "Do not use `muted` for primary content or for long passages; keep it for supporting detail under a clearer line.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/typography"
      }
    ]
  },
  "switch": {
    "use": "Use Switch for a single setting that is either on or off and takes effect the moment it is changed.",
    "avoid": "Do not use a switch in a form that needs Save, for a choice between two named things, or to start an action.",
    "instead": [
      {
        "component": "Checkbox",
        "when": "the change only applies after Save or Submit"
      },
      {
        "component": "Segmented",
        "when": "the choice is between two named options, not on and off"
      },
      {
        "component": "Button",
        "when": "pressing it starts an action instead of changing a state"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Apply the change as soon as the switch moves, with no Save button; if you cannot, use a Checkbox.",
        "source": "https://www.nngroup.com/articles/toggle-switch-guidelines/",
        "checkedBy": "toggle-acts-now"
      },
      {
        "kind": "do",
        "text": "Write `label` as the thing that is on, keyword first: \"Workout reminders\", not \"Do you want reminders?\".",
        "source": "https://www.nngroup.com/articles/toggle-switch-guidelines/"
      },
      {
        "kind": "do",
        "text": "Check `label` by reading it with \"on\" and \"off\" after it; if either sounds wrong, rewrite it.",
        "source": "https://www.nngroup.com/articles/toggle-switch-guidelines/"
      },
      {
        "kind": "dont",
        "text": "Do not word `label` as a negative (\"Disable sounds\"); on must mean the feature is on.",
        "source": "https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/",
        "checkedBy": "use-switch-label"
      },
      {
        "kind": "do",
        "text": "Place switches in a list of settings, one per row; outside a list use an IconButton with `selected`.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/toggles"
      },
      {
        "kind": "dont",
        "text": "Do not mix switches with fields that wait for Save in one form; people cannot tell which changes have applied.",
        "source": "https://www.nngroup.com/articles/toggle-switch-guidelines/"
      }
    ]
  },
  "checkbox": {
    "use": "Use Checkbox when people can pick any number of options from a list, or to agree to a single statement in a form.",
    "avoid": "Do not use checkboxes when only one option can be chosen, or for a setting that applies at once.",
    "instead": [
      {
        "component": "RadioGroup",
        "when": "only one of the options can be chosen"
      },
      {
        "component": "Switch",
        "when": "it is a setting that takes effect immediately"
      },
      {
        "component": "ChipGroup",
        "when": "the options are short filters shown side by side"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use checkboxes only where any number, including none, may be chosen; if choices exclude each other use RadioGroup.",
        "source": "https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/"
      },
      {
        "kind": "do",
        "text": "Word `label` so that checked means yes: \"Email me class changes\", not \"Do not email me\".",
        "source": "https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/",
        "checkedBy": "use-checkbox-label"
      },
      {
        "kind": "do",
        "text": "Stack checkboxes one per line under a visible question or heading that says what is being chosen.",
        "source": "https://design-system.service.gov.uk/components/checkboxes/"
      },
      {
        "kind": "dont",
        "text": "Do not pre-check options, above all consent ones; people miss them and submit an answer they did not give.",
        "source": "https://design-system.service.gov.uk/components/checkboxes/"
      },
      {
        "kind": "dont",
        "text": "Do not make a checkbox act the moment it is ticked; it waits for Save, and a Switch is the control that acts at once.",
        "source": "https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/",
        "checkedBy": "toggle-acts-now"
      },
      {
        "kind": "dont",
        "text": "Use `labelHidden` only for a task row whose own text names it; the box then needs its full 44 pt touch area.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html",
        "checkedBy": "tap-target"
      }
    ]
  },
  "radio": {
    "use": "Use RadioGroup when people must pick exactly one of a few options and should see all of them at once.",
    "avoid": "Do not use it when several options can be chosen, for a single on or off choice, or for a long list.",
    "instead": [
      {
        "component": "Checkbox",
        "when": "more than one option, or none, can be chosen"
      },
      {
        "component": "Select",
        "when": "there are more than about seven options"
      },
      {
        "component": "Segmented",
        "when": "there are 2 to 5 short options that switch a view"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use RadioGroup only for options that exclude each other, where exactly one must be chosen.",
        "source": "https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/"
      },
      {
        "kind": "dont",
        "text": "Do not list more than 7 options; past that use a Select so the list does not fill the screen.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/toggles",
        "checkedBy": "many-options-menu"
      },
      {
        "kind": "do",
        "text": "Show the question as visible text above the group and pass the same words as `label`; `label` alone is only read out.",
        "source": "https://design-system.service.gov.uk/components/radios/"
      },
      {
        "kind": "do",
        "text": "Make the options cover every case and not overlap; add \"None\" or \"Other\" when that is a valid answer.",
        "source": "https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/"
      },
      {
        "kind": "do",
        "text": "Set `value` to the safest or most common option, never to one that costs money or shares data.",
        "source": "https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/"
      },
      {
        "kind": "do",
        "text": "Keep option labels short and parallel, and order them in a way people can predict (alphabetical, or smallest first).",
        "source": "https://design-system.service.gov.uk/components/radios/"
      }
    ]
  },
  "slider": {
    "use": "Use Slider to set a rough value on a range where the feel matters more than the exact number, such as effort or brightness.",
    "avoid": "Do not use a slider when the exact value matters, for a count of things, or for a range with only a few values.",
    "instead": [
      {
        "component": "NumberStepper",
        "when": "the value is a small exact count, such as guests or sets"
      },
      {
        "component": "TextField",
        "when": "people know the exact number, such as weight or age"
      },
      {
        "component": "Rating",
        "when": "the value is a score out of five"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use a slider only when an approximate value is good enough; for an exact number use a TextField or NumberStepper.",
        "source": "https://www.nngroup.com/articles/gui-slider-controls/"
      },
      {
        "kind": "dont",
        "text": "Do not use a slider for fewer than 6 steps or for a count of things; step those with NumberStepper.",
        "source": "https://www.nngroup.com/articles/gui-slider-controls/",
        "checkedBy": "small-counts-step"
      },
      {
        "kind": "do",
        "text": "Choose `step` so that `min` to `max` holds no more values than a thumb can land on, roughly 20 or fewer on a phone.",
        "source": "https://www.nngroup.com/articles/gui-slider-controls/",
        "checkedBy": "use-slider-steps"
      },
      {
        "kind": "do",
        "text": "Pass `format` with the unit (\"6/10\", \"45 min\") so the value shown above the track and read out means something.",
        "source": "https://www.nngroup.com/articles/gui-slider-controls/"
      },
      {
        "kind": "do",
        "text": "Put the lowest value at the start of the track and the highest at the end, and start at a sensible default, not a random value.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/sliders"
      },
      {
        "kind": "dont",
        "text": "Use `labelHidden` only when the row already names the value in visible text right beside the slider.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/sliders"
      }
    ]
  },
  "progress": {
    "use": "Use ProgressLine to show how far along a measurable thing is, such as a goal, an upload or steps completed.",
    "avoid": "Do not use it when you cannot measure progress, or for a quantity that can go over its limit.",
    "instead": [
      {
        "component": "Spinner",
        "when": "the wait is short and its length is unknown"
      },
      {
        "component": "StepIndicator",
        "when": "progress is a small number of named steps"
      },
      {
        "component": "Meter",
        "when": "the value is a quantity against a limit, such as a budget"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Show a ProgressLine, not a Spinner, for any wait of 10 seconds or more, with text that says what is happening.",
        "source": "https://www.nngroup.com/articles/progress-indicators/"
      },
      {
        "kind": "do",
        "text": "Put the figure in words next to the bar (\"3 of 5 workouts\", \"60%\"); the bar alone has no label or name.",
        "source": "https://www.nngroup.com/articles/progress-indicators/"
      },
      {
        "kind": "do",
        "text": "Report `value` honestly and evenly; never jump to 90% and then stall, and never move it backwards.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/progress-indicators"
      },
      {
        "kind": "do",
        "text": "If the work stalls or fails, replace the bar with a message that says what went wrong and what to do.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/progress-indicators"
      },
      {
        "kind": "dont",
        "text": "Do not use `color` as the only sign of a state such as behind or over; say it in the text beside the bar.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      },
      {
        "kind": "do",
        "text": "For a long task people can stop safely, put a Cancel button beside the bar.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/progress-indicators"
      }
    ]
  },
  "spinner": {
    "use": "Use Spinner for a short wait of unknown length in one part of the screen, such as saving or loading a section.",
    "avoid": "Do not use it for a whole screen of content, for waits under a second, or for waits longer than about 10 seconds.",
    "instead": [
      {
        "component": "Skeleton",
        "when": "a whole screen or list of content is loading"
      },
      {
        "component": "ProgressLine",
        "when": "the wait is 10 seconds or more, or progress can be measured"
      },
      {
        "component": "Button",
        "when": "the wait follows a button press; return a promise from its `onPress`"
      }
    ],
    "rules": [
      {
        "kind": "dont",
        "text": "Do not show a spinner for a wait under 1 second; a moving indicator that flashes by only distracts.",
        "source": "https://www.nngroup.com/articles/progress-indicators/"
      },
      {
        "kind": "do",
        "text": "Use a Spinner for waits of about 2 to 10 seconds; past 10 seconds switch to a ProgressLine with an estimate.",
        "source": "https://www.nngroup.com/articles/progress-indicators/"
      },
      {
        "kind": "do",
        "text": "Set `label` to what is happening (\"Saving workout\"), not the default \"Loading\", and show the same words beside it.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/progress-indicators",
        "checkedBy": "use-spinner-label"
      },
      {
        "kind": "dont",
        "text": "Do not show more than one spinner on a screen; use one for the area that is waiting, or Skeleton for many parts.",
        "source": "https://carbondesignsystem.com/components/loading/usage/"
      },
      {
        "kind": "dont",
        "text": "Do not use a spinner for content that fills the screen as it arrives; show Skeleton in the shape of the content.",
        "source": "https://carbondesignsystem.com/components/loading/usage/"
      },
      {
        "kind": "do",
        "text": "Keep the spinner in the place where the result will appear, and remove it the moment the work ends or fails.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/progress-indicators"
      }
    ]
  },
  "text-field": {
    "use": "Use TextField when people type a short answer of their own, such as a name, an email address or a number.",
    "avoid": "Do not use it when the answer is one of a known set of options, or for search.",
    "instead": [
      {
        "component": "Select",
        "when": "the answer is one of a known list of options"
      },
      {
        "component": "SearchField",
        "when": "the text is a search query"
      },
      {
        "component": "OtpInput",
        "when": "the answer is a short one-time code"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Give every field a short visible `label` in sentence case with no colon: \"Email address\".",
        "source": "https://design-system.service.gov.uk/components/text-input/",
        "checkedBy": "field-label"
      },
      {
        "kind": "dont",
        "text": "Do not use `placeholder` for the label or for instructions; it vanishes on typing. Use it only for an example.",
        "source": "https://www.nngroup.com/articles/form-design-placeholders/"
      },
      {
        "kind": "do",
        "text": "Write `error` as what went wrong and how to fix it, in the label's words: \"Enter an email address with an @\".",
        "source": "https://design-system.service.gov.uk/components/error-message/"
      },
      {
        "kind": "dont",
        "text": "Do not write \"Invalid\", \"Required\", \"Please\" or \"Oops\" in `error`, and never clear what the person typed.",
        "source": "https://design-system.service.gov.uk/components/error-message/",
        "checkedBy": "use-field-error"
      },
      {
        "kind": "do",
        "text": "Set `keyboardType`, `autoComplete` and `secureTextEntry` to match the answer: number pad, email, password.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/text-fields"
      },
      {
        "kind": "do",
        "text": "Show the measure with `unit` (\"kg\", \"min\") and also name it in `label` (\"Weight in kg\"); accept it if typed.",
        "source": "https://design-system.service.gov.uk/components/text-input/"
      }
    ]
  },
  "badge": {
    "use": "Use Badge for a small count or a one-word status attached to something, such as unread items or \"New\".",
    "avoid": "Do not use it for something that never changes, for a sentence, or as a control people can press.",
    "instead": [
      {
        "component": "Chip",
        "when": "the label can be pressed to filter or select"
      },
      {
        "component": "Banner",
        "when": "the status needs a sentence or an action"
      },
      {
        "component": "Txt",
        "when": "the label is permanent, not a state that comes and goes"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Show a badge only for something new or changed that needs attention, and remove it once the person has seen it.",
        "source": "https://www.nngroup.com/articles/indicators-validations-notifications/"
      },
      {
        "kind": "dont",
        "text": "Do not badge everything; keep to the few items that truly need attention, so a badge still means something.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/tab-bars"
      },
      {
        "kind": "do",
        "text": "Pass a number for a count (shown as \"99+\" past the limit) or a tag of at most 4 characters; put longer text in the row.",
        "source": "https://www.nngroup.com/articles/indicators-validations-notifications/",
        "checkedBy": "badge-count"
      },
      {
        "kind": "do",
        "text": "Place the badge on or right beside the thing it describes, never loose in a corner of the screen.",
        "source": "https://www.nngroup.com/articles/indicators-validations-notifications/"
      },
      {
        "kind": "dont",
        "text": "Do not let `tone` alone carry the meaning; the value or the row text must say it too (\"Overdue\", not a red dot).",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      },
      {
        "kind": "do",
        "text": "With a dot (no `value`), add what it means to the row's own label (\"Inbox, unread messages\"); the dot is not read out.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      }
    ]
  },
  "avatar": {
    "use": "Use Avatar to stand for a person, next to their name or in a place where people expect to see who it is.",
    "avoid": "Do not use it for things that are not people, such as teams, places, categories or app features.",
    "instead": [
      {
        "component": "AvatarGroup",
        "when": "several people are shown together"
      },
      {
        "component": "IconTile",
        "when": "the picture stands for a thing or a category, not a person"
      },
      {
        "component": "IconButton",
        "when": "the picture is a control that opens the account or profile"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Pass the person's full display name as `name`; it gives the initials and is what screen readers say.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/icons",
        "checkedBy": "use-avatar-name"
      },
      {
        "kind": "do",
        "text": "Show the name as text next to the avatar wherever space allows; two initials do not identify a person.",
        "source": "https://www.nngroup.com/articles/icon-usability/"
      },
      {
        "kind": "do",
        "text": "Use one `size` for all avatars in a list: `sm` in dense rows, `md` in lists, `lg` only on a profile header.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/icons"
      },
      {
        "kind": "dont",
        "text": "Do not make a bare Avatar the only way to open a profile; wrap the row in a control with its own label.",
        "source": "https://www.nngroup.com/articles/icon-usability/"
      },
      {
        "kind": "do",
        "text": "When the name is printed beside the avatar, group the two as one element so the name is read once, not twice.",
        "source": "https://www.w3.org/WAI/tutorials/images/decorative/"
      }
    ]
  },
  "divider": {
    "use": "Use it to draw a thin line between groups of content inside a card or a list when space alone does not show where one group ends.",
    "avoid": "Do not use it to separate every item on a screen or to stand in for a section title.",
    "instead": [
      {
        "component": "SectionHeader",
        "when": "a new section starts and needs a name"
      },
      {
        "component": "ListGroup",
        "when": "the lines sit between rows; rows draw their own"
      },
      {
        "component": "Card",
        "when": "a group needs its own surface, not a line"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Group with space first: add a Divider only where related items already sit close and the groups still run together.",
        "source": "https://www.nngroup.com/articles/gestalt-proximity/"
      },
      {
        "kind": "dont",
        "text": "Do not put a Divider between a title and the content it names; a title must sit closer to its own section than to the one above.",
        "source": "https://www.nngroup.com/articles/gestalt-proximity/"
      },
      {
        "kind": "do",
        "text": "Use Divider inside lists and containers such as Card, between groups of content, not around a single item.",
        "source": "https://m3.material.io/components/divider/guidelines"
      },
      {
        "kind": "dont",
        "text": "Do not add a Divider between ListRow items; rows draw their own lines, and ListGroup adds the header and space around a group.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/lists-and-tables"
      }
    ]
  },
  "scrollbar": {
    "use": "Use ScrollArea on the web for a panel or preview that scrolls on its own and should wear the brand scrollbar.",
    "avoid": "Do not use it for the main page scroll, on a phone screen, or around content that already fits.",
    "instead": [
      {
        "component": "Page",
        "when": "the whole screen scrolls"
      },
      {
        "component": "Sheet",
        "when": "the content sits in a sheet, which already scrolls"
      },
      {
        "component": "Shelf",
        "when": "a row of cards scrolls sideways"
      }
    ],
    "rules": [
      {
        "kind": "dont",
        "text": "Do not put a ScrollArea inside another scroller that moves the same way; a vertical area inside a vertical page traps the scroll.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/scroll-views",
        "checkedBy": "nested-scroll"
      },
      {
        "kind": "dont",
        "text": "Do not show a scrollbar on a screen drawn for iOS or Android; the system flashes its own indicator while content moves.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/scroll-views",
        "checkedBy": "phone-scrollbar"
      },
      {
        "kind": "do",
        "text": "Give ScrollArea a `maxHeight` only when content can exceed it; a scrollbar with nothing more to scroll to frustrates people.",
        "source": "https://www.nngroup.com/articles/scrolling-and-scrollbars/"
      },
      {
        "kind": "do",
        "text": "Let a partly cut row or card show at the edge of a ScrollArea, so people see there is more before any scrollbar appears.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/scroll-views"
      },
      {
        "kind": "dont",
        "text": "Do not make a ScrollArea scroll sideways for text or lists; keep scrolling vertical and let content wrap.",
        "source": "https://www.nngroup.com/articles/scrolling-and-scrollbars/"
      },
      {
        "kind": "do",
        "text": "Keep the first screen of a ScrollArea useful on its own: put what matters most at the top, above the scroll.",
        "source": "https://www.nngroup.com/articles/scrolling-and-scrollbars/"
      }
    ]
  },
  "step-indicator": {
    "use": "Use it to show how far someone is through a short flow with a fixed order, such as onboarding or checkout.",
    "avoid": "Do not use it for loading, for steps that can be done in any order, or when the number of steps changes along the way.",
    "instead": [
      {
        "component": "ProgressLine",
        "when": "you show how much of a task or a wait is done, not which step"
      },
      {
        "component": "Tabs",
        "when": "people may open the parts in any order"
      },
      {
        "component": "Pagination",
        "when": "people move through pages of results"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use StepIndicator only for a flow of three or more steps in a fixed order; a two-step flow does not need one.",
        "source": "https://carbondesignsystem.com/components/progress-indicator/usage/"
      },
      {
        "kind": "dont",
        "text": "Do not pass a `count` above 10; more marks than that cannot be counted at a glance.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/page-controls",
        "checkedBy": "use-steps-count"
      },
      {
        "kind": "dont",
        "text": "Do not change `count` during a flow; if answers add or remove steps, leave the indicator out.",
        "source": "https://carbondesignsystem.com/components/progress-indicator/usage/"
      },
      {
        "kind": "do",
        "text": "Show the StepIndicator on every screen of the flow, in the same place, so people always know how many steps remain.",
        "source": "https://www.nngroup.com/articles/wizards/"
      },
      {
        "kind": "do",
        "text": "Pair it with a button that names the next step (\"Add payment\"), not a bare \"Next\".",
        "source": "https://www.nngroup.com/articles/wizards/"
      },
      {
        "kind": "dont",
        "text": "Do not let people skip ahead from a step they have not finished; keep `step` moving one at a time.",
        "source": "https://www.nngroup.com/articles/wizards/"
      }
    ]
  },
  "card": {
    "use": "Use it to group a few short, related facts about one thing, often as a way into its detail screen.",
    "avoid": "Do not use cards for a long list of similar items that people scan, search or compare.",
    "instead": [
      {
        "component": "ListRow",
        "when": "the items are alike and people scan or compare them"
      },
      {
        "component": "Banner",
        "when": "the content is a message people must notice"
      },
      {
        "component": "StatTile",
        "when": "the card would hold only a number and its label"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep one Card to one thing: a few short facts, with the detail on the screen it opens.",
        "source": "https://www.nngroup.com/articles/cards-component/"
      },
      {
        "kind": "dont",
        "text": "Do not show many like items (products, posts, results) as a column of cards; use ListRow so they can be scanned and compared.",
        "source": "https://www.nngroup.com/articles/cards-component/"
      },
      {
        "kind": "do",
        "text": "With `onPress`, make the whole Card open one destination and name it with `accessibilityLabel` that reads the content.",
        "source": "https://www.nngroup.com/articles/cards-component/"
      },
      {
        "kind": "dont",
        "text": "Do not put a Button or Link inside a Card that has `onPress`; place the second action beside or under the card.",
        "source": "https://carbondesignsystem.com/components/tile/usage/",
        "checkedBy": "nested-pressable"
      },
      {
        "kind": "do",
        "text": "In a set of cards, keep one `tone` and one width for all of them; save `tone=\"accent\"` for a single card.",
        "source": "https://carbondesignsystem.com/components/tile/usage/"
      },
      {
        "kind": "dont",
        "text": "Do not rely on the `status` outline alone; say the state in the card text as well (\"Over budget\").",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      }
    ]
  },
  "list-row": {
    "use": "Use ListRow for items of the same kind that people scan down, each with a short title and at most one extra fact, grouped in a ListGroup.",
    "avoid": "Do not use it for long text, for items of mixed shape, or for rows that open in place.",
    "instead": [
      {
        "component": "Card",
        "when": "items differ in shape or carry pictures and several facts"
      },
      {
        "component": "Accordion",
        "when": "tapping the row should reveal text in place"
      },
      {
        "component": "DataTable",
        "when": "each item has several values to compare in columns"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep `title` to a few words that fit one line, and `subtitle` to one short fact; move longer text to the detail screen.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/lists-and-tables",
        "checkedBy": "truncated"
      },
      {
        "kind": "do",
        "text": "Give every row in a ListGroup the same parts in the same places: the same kind of `leading`, `subtitle` and `trailing`.",
        "source": "https://www.nngroup.com/articles/list-entries/"
      },
      {
        "kind": "do",
        "text": "Put the most important fact in `title`; use `trailing` only for a short value or a Badge, and at most two or three kinds of marker.",
        "source": "https://www.nngroup.com/articles/list-entries/"
      },
      {
        "kind": "do",
        "text": "Set `onPress` only on rows that open another screen, so the chevron always means \"goes somewhere\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/lists-and-tables"
      },
      {
        "kind": "dont",
        "text": "Do not put a pressable control in `trailing` or `leading` of a row with `onPress`; use `leadingControl` for a checkbox.",
        "source": "https://carbondesignsystem.com/components/tile/usage/",
        "checkedBy": "nested-pressable"
      },
      {
        "kind": "do",
        "text": "Pass `title` to ListGroup when a screen has more than one group, so each list has a name people and screen readers can use.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/lists-and-tables"
      }
    ]
  },
  "date-tile": {
    "use": "Use it at the start of a schedule row to show the day an event falls on.",
    "avoid": "Do not use it as the only place a date appears, for date ranges, or as a way to pick a date.",
    "instead": [
      {
        "component": "Calendar",
        "when": "people choose a date or see a whole month"
      },
      {
        "component": "WeekStrip",
        "when": "people move between the days of one week"
      },
      {
        "component": "Timeline",
        "when": "events are shown in order with their times"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Write the month and time in the text beside the tile (\"5 January, 6:30pm\"); the tile shows only the weekday and day number.",
        "source": "https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/style-guides/a-to-z-style-guide/"
      },
      {
        "kind": "do",
        "text": "In that text, write dates as \"5 January\" without \"th\" or \"st\", and shorten the month (\"5 Jan\") only where space is tight.",
        "source": "https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/style-guides/a-to-z-style-guide/"
      },
      {
        "kind": "do",
        "text": "Use DateTile as the `leading` of every row in a schedule list, or of none, so rows stay comparable.",
        "source": "https://www.nngroup.com/articles/list-entries/"
      },
      {
        "kind": "dont",
        "text": "Do not use the tile colour to carry meaning such as \"today\" or \"cancelled\"; say it in the row text or a Badge.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      }
    ]
  },
  "section-header": {
    "use": "Use it to name a group of content on a screen, with an optional link to the full list.",
    "avoid": "Do not use it as the screen title, or above a group that has only one obvious item.",
    "instead": [
      {
        "component": "ScreenTitle",
        "when": "the text names the whole screen"
      },
      {
        "component": "ListGroup",
        "when": "the title belongs to one group of rows; pass it as `title`"
      },
      {
        "component": "Divider",
        "when": "groups need separating but no name"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Make `title` say what the section holds in one to three words (\"Upcoming classes\"), not a generic word like \"More\".",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html"
      },
      {
        "kind": "do",
        "text": "Write `title` as a noun or short noun phrase with no full stop at the end.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/lists-and-tables",
        "checkedBy": "use-section-title"
      },
      {
        "kind": "do",
        "text": "Keep more space above a SectionHeader than between it and its content, so it reads as the title of what follows.",
        "source": "https://www.nngroup.com/articles/gestalt-proximity/"
      },
      {
        "kind": "dont",
        "text": "Do not use `action` for commands such as \"Add\" or \"Edit\"; it is announced as a link, so it must go somewhere.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html"
      }
    ]
  },
  "segmented": {
    "use": "Use it to switch one view between two to five closely related modes, such as Week and Month.",
    "avoid": "Do not use it to move between separate sections of the app, to run actions, or for more than five options.",
    "instead": [
      {
        "component": "Tabs",
        "when": "each option is its own panel of content, or options need counts"
      },
      {
        "component": "TabBar",
        "when": "the options are the main sections of the app"
      },
      {
        "component": "Select",
        "when": "there are more than five options or the labels are long"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Give Segmented two to five `options`; on a phone five is the most that stays readable.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/segmented-controls",
        "checkedBy": "segments-few-and-short"
      },
      {
        "kind": "do",
        "text": "Write each option `label` as a noun or noun phrase of one or two words (\"Week\", \"Month\"), all about the same length.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/segmented-controls",
        "checkedBy": "segments-few-and-short"
      },
      {
        "kind": "do",
        "text": "Use it for closely related choices that change the same view; every option must be a state of that view.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/segmented-controls"
      },
      {
        "kind": "dont",
        "text": "Do not make a segment run an action such as \"Share\"; every segment selects, none commands.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/segmented-controls"
      },
      {
        "kind": "dont",
        "text": "Do not mix text-only and `swatch` options in one control; give every option the same kind of content.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/segmented-controls"
      },
      {
        "kind": "do",
        "text": "Set `label` to what is being chosen (\"Range\"); it is not shown, but it names the control for screen readers.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html"
      }
    ]
  },
  "search": {
    "use": "Use it at the top of a list or collection so people can find items by typing.",
    "avoid": "Do not use it for lists short enough to scan, or as a general text input.",
    "instead": [
      {
        "component": "FilterBar",
        "when": "people narrow a list by a few fixed properties, not free text"
      },
      {
        "component": "Combobox",
        "when": "people pick one value from a long list in a form"
      },
      {
        "component": "CommandPalette",
        "when": "search runs commands or jumps anywhere in the app"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Set `label` to what can be searched (\"Search workouts\"); it is the placeholder and the accessible name, so \"Search\" alone is too little.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/search-fields",
        "checkedBy": "field-label"
      },
      {
        "kind": "do",
        "text": "Filter results on every `onChangeText`, while people type, instead of waiting for a submit.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/search-fields"
      },
      {
        "kind": "do",
        "text": "Place SearchField directly above the list it searches, and keep it pinned when that list scrolls.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/search-fields"
      },
      {
        "kind": "do",
        "text": "Show the field open and at full width (27 characters or more), not hidden behind a lone search icon, wherever there is room.",
        "source": "https://www.nngroup.com/articles/magnifying-glass-icon/"
      },
      {
        "kind": "do",
        "text": "Announce the result count when it changes (\"5 results\"), without moving focus out of the field.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html"
      },
      {
        "kind": "do",
        "text": "Search the widest set first and let people narrow it with a filter; do not start limited to a subset.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/search-fields"
      }
    ]
  },
  "tabs": {
    "use": "Use Tabs to split one screen into a few parallel panels of the same kind, where people need one at a time.",
    "avoid": "Do not use Tabs when people must compare the panels, for steps in order, or for the main sections of the app.",
    "instead": [
      {
        "component": "Segmented",
        "when": "the options change how one view is shown, not which content"
      },
      {
        "component": "TabBar",
        "when": "the options are the top-level sections of the app"
      },
      {
        "component": "Accordion",
        "when": "there are many sections or the labels are long"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep each option `label` to one or two plain words (\"All\", \"Mine\"), in one capitalisation style, never all capitals.",
        "source": "https://www.nngroup.com/articles/tabs-used-right/",
        "checkedBy": "use-tab-labels"
      },
      {
        "kind": "do",
        "text": "Use as few tabs as fit one row without scrolling; if they do not fit, use another pattern.",
        "source": "https://www.nngroup.com/articles/tabs-used-right/"
      },
      {
        "kind": "do",
        "text": "Put the most used panel first and make it the starting `value`.",
        "source": "https://www.nngroup.com/articles/tabs-used-right/"
      },
      {
        "kind": "dont",
        "text": "Do not hide content behind Tabs that people need to see side by side; show it on one screen instead.",
        "source": "https://www.nngroup.com/articles/tabs-used-right/"
      },
      {
        "kind": "do",
        "text": "Give every panel the same layout with different data, and keep the Tabs directly above the panel they switch.",
        "source": "https://www.nngroup.com/articles/tabs-used-right/"
      },
      {
        "kind": "dont",
        "text": "Do not put Tabs inside a panel of other Tabs; one row of tabs per screen.",
        "source": "https://www.nngroup.com/articles/tabs-used-right/"
      }
    ]
  },
  "banner": {
    "use": "Use it for one message about the screen or the service that should stay visible until the person has dealt with it.",
    "avoid": "Do not use it for brief feedback after an action, for form field errors, or for more than one message at a time.",
    "instead": [
      {
        "component": "Snackbar",
        "when": "the message confirms an action just taken and can disappear"
      },
      {
        "component": "Dialog",
        "when": "the person must decide before going on"
      },
      {
        "component": "EmptyState",
        "when": "the message explains why the screen has no content"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Show at most one Banner per screen; merge messages or keep the most important one.",
        "source": "https://design-system.service.gov.uk/components/notification-banner/",
        "checkedBy": "stacked-banners"
      },
      {
        "kind": "do",
        "text": "Keep `title` short with no full stop, and `body` to one or two short sentences that do not repeat the title.",
        "source": "https://carbondesignsystem.com/components/notification/usage/"
      },
      {
        "kind": "do",
        "text": "Give a Banner at most one `action`, named for what it does (\"Update payment\"), not \"OK\".",
        "source": "https://carbondesignsystem.com/components/notification/usage/",
        "checkedBy": "use-banner-action"
      },
      {
        "kind": "dont",
        "text": "Do not use `tone=\"danger\"` for form validation errors; show those on the fields themselves.",
        "source": "https://design-system.service.gov.uk/components/notification-banner/"
      },
      {
        "kind": "do",
        "text": "Place the Banner at the top of the content, above the screen title or first section, at the content width.",
        "source": "https://design-system.service.gov.uk/components/notification-banner/"
      },
      {
        "kind": "do",
        "text": "Remove a `tone=\"success\"` Banner when the person leaves the screen, and state the result in the `title`, not by colour.",
        "source": "https://design-system.service.gov.uk/components/notification-banner/"
      }
    ]
  },
  "snackbar": {
    "use": "Use it for a short confirmation of something the person just did, with an optional Undo.",
    "avoid": "Do not use it for errors that need fixing, for anything people must read or act on, or for messages unrelated to their last action.",
    "instead": [
      {
        "component": "Banner",
        "when": "the message must stay until it is handled"
      },
      {
        "component": "Dialog",
        "when": "the person must choose before continuing"
      },
      {
        "component": "Tooltip",
        "when": "the text explains a control, not an event"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep the message to two lines at most, and say what happened (\"Booked Vinyasa 60, 18:30\"), not \"Success\".",
        "source": "https://carbondesignsystem.com/components/notification/usage/",
        "checkedBy": "use-snackbar-message"
      },
      {
        "kind": "dont",
        "text": "Do not put the only copy of important information in a Snackbar; it leaves on its own, so the result must also show on the screen.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html"
      },
      {
        "kind": "do",
        "text": "Offer at most one action, and only one that can also be done elsewhere after the message has gone.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html"
      },
      {
        "kind": "do",
        "text": "Use `tone=\"danger\"` only for failures that matter right now; it interrupts screen readers, the other tones wait their turn.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html"
      },
      {
        "kind": "dont",
        "text": "Do not move focus to a Snackbar or open one on screen load; show it only in answer to an action.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html"
      },
      {
        "kind": "dont",
        "text": "Do not show a Snackbar for a problem the person must fix; use a Banner, which stays until dismissed.",
        "source": "https://carbondesignsystem.com/components/notification/usage/"
      }
    ]
  },
  "skeleton": {
    "use": "Use it in place of a whole screen while its content loads for the first time, when the wait is between about one and ten seconds.",
    "avoid": "Do not use it for a single button or card that is working, for waits under a second, or for long tasks such as uploads.",
    "instead": [
      {
        "component": "Spinner",
        "when": "one part of the screen or one action is working"
      },
      {
        "component": "ProgressLine",
        "when": "the wait is over ten seconds or progress can be measured"
      },
      {
        "component": "EmptyState",
        "when": "loading has finished and there is nothing to show"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use Skeleton for a full-screen load only; for one card or one action use Spinner.",
        "source": "https://www.nngroup.com/articles/skeleton-screens/"
      },
      {
        "kind": "dont",
        "text": "Do not show a Skeleton when content arrives in under 1 second; show the content directly.",
        "source": "https://www.nngroup.com/articles/skeleton-screens/"
      },
      {
        "kind": "dont",
        "text": "Do not leave a Skeleton up for more than 10 seconds; for longer waits show ProgressLine with how much is left.",
        "source": "https://www.nngroup.com/articles/skeleton-screens/"
      },
      {
        "kind": "do",
        "text": "Set `blocks` to match the screen that is coming (the same order of hero, rows, cards and chart), so nothing jumps when it loads.",
        "source": "https://www.nngroup.com/articles/skeleton-screens/"
      },
      {
        "kind": "dont",
        "text": "Do not use a Skeleton after the person submits or saves; that is an action in progress, so show a busy Button or Spinner.",
        "source": "https://carbondesignsystem.com/patterns/loading-pattern/"
      },
      {
        "kind": "dont",
        "text": "Do not show real controls or other content beside a pulsing Skeleton; it should be the only thing on the screen while it runs.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html"
      }
    ]
  },
  "chart": {
    "use": "Use LineChart or Sparkline to show how one number changes over time, and Ring to show progress towards one goal.",
    "avoid": "Do not use them when the exact figures matter more than the shape, or to compare several series or categories.",
    "instead": [
      {
        "component": "StatTile",
        "when": "one number and its change are enough"
      },
      {
        "component": "Meter",
        "when": "the value is an amount against a limit"
      },
      {
        "component": "DataTable",
        "when": "people need to read exact values"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Put the main message in words next to the chart (a title or a StatTile), so nobody has to read the line to get it.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charts"
      },
      {
        "kind": "do",
        "text": "Give LineChart an `accessibilityLabel` that names the measure and its values (\"Sessions per week, up from 3 to 7\").",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charts"
      },
      {
        "kind": "dont",
        "text": "Do not write \"rising fast\" or \"almost there\" in a chart label; give the numbers and let people judge.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charts"
      },
      {
        "kind": "dont",
        "text": "Do not pass a `color` to Ring as the only sign of a state; add a `label` or `sub` that says it (\"Over by 2\").",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      },
      {
        "kind": "do",
        "text": "Give Ring a `label` with the value (\"70%\"); without it the ring has no text for anyone who cannot see the arc.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charts",
        "checkedBy": "use-ring-label"
      },
      {
        "kind": "do",
        "text": "Use Sparkline only beside the figure it explains; the line fits its own highest and lowest value, so on its own it shows no scale.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charts"
      }
    ]
  },
  "accordion": {
    "use": "Use it for a list of independent questions or details where most people need only one or two of the answers.",
    "avoid": "Do not use it for content everyone needs to read, for very little content, or to split a form into steps.",
    "instead": [
      {
        "component": "Tabs",
        "when": "there are a few parallel sections and people switch between them"
      },
      {
        "component": "ListRow",
        "when": "each item should open its own screen"
      },
      {
        "component": "StepIndicator",
        "when": "the sections are steps to complete in order"
      }
    ],
    "rules": [
      {
        "kind": "dont",
        "text": "Do not put content that every user needs inside an Accordion; keep it visible on the screen.",
        "source": "https://design-system.service.gov.uk/components/accordion/"
      },
      {
        "kind": "do",
        "text": "Write each `title` in sentence case, short, and so that it says what the panel holds (\"Who can see my data\").",
        "source": "https://design-system.service.gov.uk/components/accordion/"
      },
      {
        "kind": "do",
        "text": "Keep each `body` to simple, short text; if it needs its own headings or controls, give it a screen.",
        "source": "https://design-system.service.gov.uk/components/accordion/"
      },
      {
        "kind": "dont",
        "text": "Do not use an Accordion when there are only one or two short items; show the text openly.",
        "source": "https://www.nngroup.com/articles/accordions-on-desktop/",
        "checkedBy": "use-accordion-count"
      },
      {
        "kind": "dont",
        "text": "Do not split a series of questions or a form across Accordion items; use one screen per step.",
        "source": "https://design-system.service.gov.uk/components/accordion/"
      },
      {
        "kind": "do",
        "text": "Prefer the brand setting that keeps several items open when people may compare answers; closing one on opening another hides it.",
        "source": "https://www.nngroup.com/articles/accordions-on-desktop/"
      }
    ]
  },
  "stat-tile": {
    "use": "Use it to show one key number with its label, and how it changed, where people need to read it at a glance.",
    "avoid": "Do not use it for a number measured against a limit, for a set of values to compare, or for text.",
    "instead": [
      {
        "component": "Meter",
        "when": "the number is measured against a budget, quota or goal"
      },
      {
        "component": "LineChart",
        "when": "the shape of the trend over time is the point"
      },
      {
        "component": "ListRow",
        "when": "the value is a detail in a list, not a headline figure"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Show only the few numbers people act on; move the rest into a list or table they can scroll.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charting-data"
      },
      {
        "kind": "do",
        "text": "Set `label` to a short noun that names the measure (\"Sessions\"); it is cut off after one line.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charting-data"
      },
      {
        "kind": "do",
        "text": "Keep `value` short and put the unit in `unit` (\"81.4\" and \"kg\"), so the figure stays on one line.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charting-data",
        "checkedBy": "split-figure"
      },
      {
        "kind": "do",
        "text": "Set `better=\"down\"` when a falling number is good news, so the change is not coloured as bad.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      },
      {
        "kind": "dont",
        "text": "Do not rely on `tone` alone to say a number is bad; add a `caption` that says why (\"over budget\").",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html",
        "checkedBy": "use-stat-tone"
      },
      {
        "kind": "do",
        "text": "Use the same period for `delta` on every tile in a row and name it nearby (\"vs last week\").",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charting-data"
      }
    ]
  },
  "meter": {
    "use": "Use it to show an amount against a known limit, such as a budget, a quota or a goal.",
    "avoid": "Do not use it for the progress of a task that is running, or for a number with no limit.",
    "instead": [
      {
        "component": "ProgressLine",
        "when": "you are showing how far a running task or a flow has got"
      },
      {
        "component": "StatTile",
        "when": "the number has no limit to compare it with"
      },
      {
        "component": "Breakdown",
        "when": "you are showing how a total splits into parts"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Set `label` to what is being measured (\"Guest passes\") and use `caption` for the period or reset date.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/gauges"
      },
      {
        "kind": "do",
        "text": "Pass `format` so both the amount and the limit carry their unit (\"€9.50\", \"3.2 GB\").",
        "source": "https://developer.apple.com/design/human-interface-guidelines/gauges"
      },
      {
        "kind": "do",
        "text": "Set `more=\"better\"` for a goal and leave the default for a budget or quota, so the colour means the right thing.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/gauges"
      },
      {
        "kind": "dont",
        "text": "Do not hide or restyle the \"left\" and \"over\" text; it tells the status to people who cannot see the colour.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      },
      {
        "kind": "do",
        "text": "Stack several meters in one column with the same `format`, so their bars can be compared by length.",
        "source": "https://www.nngroup.com/articles/dashboards-preattentive/"
      },
      {
        "kind": "dont",
        "text": "Do not pass a `max` of zero or an unknown limit; show the plain number in a StatTile instead.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/gauges",
        "checkedBy": "use-meter-max"
      }
    ]
  },
  "breakdown": {
    "use": "Use it to show how one total splits into a few parts that add up to the whole.",
    "avoid": "Do not use it for values that do not add up to a whole, for change over time, or for many small parts.",
    "instead": [
      {
        "component": "Bars",
        "when": "the values are compared with each other and do not form a whole"
      },
      {
        "component": "LineChart",
        "when": "you are showing change over time"
      },
      {
        "component": "DataTable",
        "when": "there are many categories or exact figures matter most"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Pass only parts that add up to one whole, all in the same unit.",
        "source": "https://www.nngroup.com/articles/dashboards-preattentive/"
      },
      {
        "kind": "do",
        "text": "Keep to a handful of parts and merge the small ones into \"Other\"; thin slices and near colours are hard to read.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charting-data"
      },
      {
        "kind": "do",
        "text": "Set `label` to say what is split and by what (\"Time by class type\"); it names the chart for screen readers.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charting-data"
      },
      {
        "kind": "do",
        "text": "Pass `format` so each amount shows its unit (\"12 h\"); the share is added for you.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charting-data"
      },
      {
        "kind": "dont",
        "text": "Do not refer to a part by its colour in nearby text (\"the blue part\"); use its label.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      },
      {
        "kind": "do",
        "text": "Use the same part labels in every Breakdown of the same data, so people can carry what they learned across.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/charting-data"
      }
    ]
  },
  "filter-bar": {
    "use": "Use it above a list to narrow it by one property, where exactly one option is chosen at a time.",
    "avoid": "Do not use it to switch between different views, to choose several values at once, or for settings.",
    "instead": [
      {
        "component": "Segmented",
        "when": "there are two to five fixed options that switch the view"
      },
      {
        "component": "ChipGroup",
        "when": "people can choose several values at once"
      },
      {
        "component": "Select",
        "when": "the choice is a form field, not a filter on a list"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Place the bar directly above the list it filters, so the chosen filter stays in view with the results.",
        "source": "https://baymard.com/blog/how-to-design-applied-filters"
      },
      {
        "kind": "do",
        "text": "Include an \"All\" option as the first entry, so there is always a one-tap way to clear the filter.",
        "source": "https://baymard.com/blog/how-to-design-applied-filters"
      },
      {
        "kind": "do",
        "text": "Order `options` by how often they are used; only the first `max` show before the More chip.",
        "source": "https://baymard.com/blog/how-to-design-applied-filters"
      },
      {
        "kind": "do",
        "text": "Keep each option label to one or two words, so several chips fit whole on a phone line.",
        "source": "https://baymard.com/blog/how-to-design-applied-filters"
      },
      {
        "kind": "do",
        "text": "Set `label` to the property being filtered (\"Class type\"); it titles the sheet and names the group.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html"
      },
      {
        "kind": "dont",
        "text": "Do not use filter chips to run actions or open pages; a chip only refines the content shown.",
        "source": "https://developer.android.com/develop/ui/compose/components/chip?hl=en"
      }
    ]
  },
  "week-strip": {
    "use": "Use it to show one week of activity at a glance and to let people pick a day to filter the content below.",
    "avoid": "Do not use it to enter a date in a form or to browse dates outside the current week.",
    "instead": [
      {
        "component": "Calendar",
        "when": "people need a whole month or to move between weeks"
      },
      {
        "component": "Field",
        "when": "a date is being entered in a form"
      },
      {
        "component": "Bars",
        "when": "the amount per day matters more than picking a day"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use it to filter content by day, such as sessions or tasks; use a picker for entering a date in a form.",
        "source": "https://www.sap.com/design-system/fiori-design-android/v25-8/components/calendar/usage"
      },
      {
        "kind": "do",
        "text": "Pass exactly seven consecutive days in `days`, starting on the weekday the user's locale starts with.",
        "source": "https://www.sap.com/design-system/fiori-design-android/v25-8/components/calendar/usage",
        "checkedBy": "use-week-days"
      },
      {
        "kind": "do",
        "text": "Set `today: true` on the current date and track the picked day in `selected`, since they are different states.",
        "source": "https://www.sap.com/design-system/fiori-design-android/v25-8/components/calendar/usage"
      },
      {
        "kind": "do",
        "text": "Say near the strip what the dot or count stands for (\"sessions\"), since a mark with no legend has no meaning.",
        "source": "https://www.sap.com/design-system/fiori-design-android/v25-8/components/calendar/usage"
      },
      {
        "kind": "do",
        "text": "Pass `onSelect` only when picking a day changes the content below; leave it out for a read-only summary.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html"
      },
      {
        "kind": "dont",
        "text": "Do not shrink the strip below full width; seven days side by side need all of it to stay easy to tap.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html",
        "checkedBy": "touch-target"
      }
    ]
  },
  "timeline": {
    "use": "Use it for three or more separate events that happen at different times, such as a day's plan or a history.",
    "avoid": "Do not use it for steps the user must work through, for items with no time, or for long text.",
    "instead": [
      {
        "component": "StepIndicator",
        "when": "you are showing progress through a flow"
      },
      {
        "component": "List",
        "when": "the items have no times or share the same time"
      },
      {
        "component": "Calendar",
        "when": "the events spread over many days"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep `items` in one time order from first to last; never mix orders or place an item out of sequence.",
        "source": "https://ec.europa.eu/component-library/ec/components/timeline/usage/"
      },
      {
        "kind": "do",
        "text": "Give each item a short, distinct `title` that names the event, and keep `detail` to one brief line.",
        "source": "https://ec.europa.eu/component-library/ec/components/timeline/usage/"
      },
      {
        "kind": "dont",
        "text": "Do not put full event details in an item; pass `onPress` to open a page with the rest.",
        "source": "https://design-system.dwp.gov.uk/components/timeline"
      },
      {
        "kind": "dont",
        "text": "Do not use it as a progress indicator or as a list of tasks the user must complete.",
        "source": "https://design-system.dwp.gov.uk/components/timeline"
      },
      {
        "kind": "do",
        "text": "Write every `time` in one format (\"07:00\", not \"7am\" beside \"18:00\"), so the column scans cleanly.",
        "source": "https://ec.europa.eu/component-library/ec/components/timeline/usage/"
      },
      {
        "kind": "do",
        "text": "Add \"done\" in `detail` for finished items when it matters; the filled dot is the only visual sign.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      }
    ]
  },
  "empty-state": {
    "use": "Use it where a list, search or section has finished loading and has nothing to show, to say why and what to do next.",
    "avoid": "Do not show it while content is still loading or when the load failed.",
    "instead": [
      {
        "component": "Skeleton",
        "when": "the content is still loading"
      },
      {
        "component": "Banner",
        "when": "something went wrong and the user needs to know about the error"
      }
    ],
    "rules": [
      {
        "kind": "dont",
        "text": "Do not leave the area blank: say that nothing is there, so people do not think it is loading or broken.",
        "source": "https://www.nngroup.com/articles/empty-state-interface-design/"
      },
      {
        "kind": "dont",
        "text": "Do not show the empty state while data is still loading; show progress and switch only when the result is empty.",
        "source": "https://www.nngroup.com/articles/empty-state-interface-design/"
      },
      {
        "kind": "do",
        "text": "Use `body` to say how the area gets filled (\"Star a class to see it here\"), in one sentence.",
        "source": "https://www.nngroup.com/articles/empty-state-interface-design/"
      },
      {
        "kind": "do",
        "text": "Pass `action` and `onAction` with the one next step (\"Show all\", \"Log a workout\") so the screen is not a dead end.",
        "source": "https://carbondesignsystem.com/patterns/empty-states-pattern/",
        "checkedBy": "use-empty-action"
      },
      {
        "kind": "do",
        "text": "Keep `title` short and phrase it positively where you can: \"Start by logging a workout\", not \"You have no workouts\".",
        "source": "https://carbondesignsystem.com/patterns/empty-states-pattern/"
      },
      {
        "kind": "dont",
        "text": "Do not joke or use internal terms in `title` or `body`; use plain, direct words.",
        "source": "https://carbondesignsystem.com/patterns/empty-states-pattern/"
      }
    ]
  },
  "photo-hero": {
    "use": "Use it once at the top of a screen to feature one item with a photo, a short title and one action.",
    "avoid": "Do not use it for several competing promotions, for long text, or with a photo that carries needed information.",
    "instead": [
      {
        "component": "Card",
        "when": "the item has no photo or needs more than a title and one line of detail"
      },
      {
        "component": "Carousel",
        "when": "several featured items share the same place"
      },
      {
        "component": "Shelf",
        "when": "you are listing several items with pictures"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep `title` to a few words that fit in two lines; text over a photo should stay minimal.",
        "source": "https://www.nngroup.com/articles/text-over-images/"
      },
      {
        "kind": "do",
        "text": "Test with the lightest, busiest photo you expect; hero text must still reach 4.5:1, or 3:1 when large.",
        "source": "https://www.nngroup.com/articles/text-over-images/",
        "checkedBy": "on-media-contrast"
      },
      {
        "kind": "dont",
        "text": "Do not pick photos with the subject or with detail where the text sits; the scrim darkens that area.",
        "source": "https://www.nngroup.com/articles/text-over-images/"
      },
      {
        "kind": "dont",
        "text": "Do not use a photo that contains words or facts people need; the photo is hidden from screen readers.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html"
      },
      {
        "kind": "do",
        "text": "Set `cta` to a verb for what the tap does (\"Start\"), and always pass `onPress` with it.",
        "source": "https://www.nngroup.com/articles/better-link-labels/",
        "checkedBy": "use-hero-cta"
      },
      {
        "kind": "do",
        "text": "Use `meta` for one short fact (\"45 min\"); it is cut off after one line.",
        "source": "https://www.nngroup.com/articles/text-over-images/"
      }
    ]
  },
  "shelf": {
    "use": "Use a shelf for a short set of closely related cards that people browse sideways, such as programs or recent items.",
    "avoid": "Do not use it for long lists, for unrelated items, or for content people must not miss.",
    "instead": [
      {
        "component": "List",
        "when": "there are many items or people need to scan and compare them all"
      },
      {
        "component": "Grid",
        "when": "all the cards should be visible at once"
      },
      {
        "component": "Carousel",
        "when": "one full-width card shows at a time with a pager"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep the shelf short enough to reach the last card in 3 to 4 swipes; show longer sets as a list.",
        "source": "https://www.nngroup.com/articles/mobile-carousels/",
        "checkedBy": "use-shelf-length"
      },
      {
        "kind": "do",
        "text": "Put the most interesting card first, since the first card sets what people expect from the rest.",
        "source": "https://www.nngroup.com/articles/mobile-carousels/"
      },
      {
        "kind": "do",
        "text": "Keep all cards in one shelf of the same kind, so people can predict what is off screen.",
        "source": "https://www.nngroup.com/articles/mobile-carousels/"
      },
      {
        "kind": "do",
        "text": "Let the cut-off next card show that the row scrolls; do not rely on dots, which people often miss.",
        "source": "https://www.nngroup.com/articles/mobile-carousels/",
        "checkedBy": "shelf-shows-more"
      },
      {
        "kind": "dont",
        "text": "Do not put content people must see only in a shelf; make it reachable another way, such as `action` \"See all\".",
        "source": "https://www.nngroup.com/articles/mobile-carousels/"
      },
      {
        "kind": "do",
        "text": "Set `title` to name the group (\"Programs\"), so the cards have a heading and `action` has a clear target.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html"
      }
    ]
  },
  "sheet": {
    "use": "Use a sheet for a short task or a few choices that belong to the screen behind it, such as filters or a quick form.",
    "avoid": "Do not use it for long or multi-step work, for moving between pages, or for a yes or no decision.",
    "instead": [
      {
        "component": "Dialog",
        "when": "the user must confirm or cancel one decision"
      },
      {
        "component": "ActionSheet",
        "when": "the content is only a list of actions on one item"
      },
      {
        "component": "Menu",
        "when": "a few commands should open next to the control that was tapped"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep the task short: if the content needs several steps or a lot of reading, push a full screen instead.",
        "source": "https://www.nngroup.com/articles/bottom-sheet/"
      },
      {
        "kind": "dont",
        "text": "Do not open a sheet from inside a sheet; close the first one before showing the next.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/sheets"
      },
      {
        "kind": "dont",
        "text": "Do not use a sheet to move between pages of the app; it is for a brief side step from the current screen.",
        "source": "https://www.nngroup.com/articles/bottom-sheet/"
      },
      {
        "kind": "do",
        "text": "Give the sheet a visible close button as well as the grabber, since a swipe down is easy to miss and hard for some people.",
        "source": "https://www.nngroup.com/articles/bottom-sheet/"
      },
      {
        "kind": "do",
        "text": "Set `title` to the task in a few words (\"Filter classes\"), since it is also the name screen readers announce.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/sheets"
      },
      {
        "kind": "do",
        "text": "Pair a button that saves (\"Apply\", \"Done\") with a way to leave without saving, so finishing is not the only exit.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/sheets"
      }
    ]
  },
  "dialog": {
    "use": "Use a dialog to make the user confirm an uncommon action with serious results, such as losing data that cannot be restored.",
    "avoid": "Do not use it for routine or undoable actions, for plain information, or when the app starts.",
    "instead": [
      {
        "component": "Snackbar",
        "when": "the action can be undone, so a short message with Undo is enough"
      },
      {
        "component": "Banner",
        "when": "you only need to tell the user something and no decision is needed"
      },
      {
        "component": "ActionSheet",
        "when": "the user must pick between more than two ways to go on"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Confirm only uncommon actions that cannot be undone; frequent dialogs teach people to tap through without reading.",
        "source": "https://www.nngroup.com/articles/confirmation-dialog/"
      },
      {
        "kind": "dont",
        "text": "Do not show a dialog just to give information; put it in the page where it applies.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/alerts"
      },
      {
        "kind": "do",
        "text": "Make `title` restate the specific action (\"End this workout?\"), never \"Are you sure?\" or \"Error\".",
        "source": "https://www.nngroup.com/articles/confirmation-dialog/",
        "checkedBy": "use-dialog-wording"
      },
      {
        "kind": "do",
        "text": "Set `confirm` to a one or two word verb for the outcome (\"Delete plan\"), never \"OK\" or \"Yes\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/alerts"
      },
      {
        "kind": "do",
        "text": "Use `body` only to state what will be lost, in one short sentence, and keep `title` to two lines at most.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/alerts"
      },
      {
        "kind": "do",
        "text": "Set `destructive` when confirming loses data, and keep the Cancel button so there is always a safe way out.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/alerts"
      }
    ]
  },
  "fab": {
    "use": "Use it for the one most common, constructive action of a screen, such as creating or logging something.",
    "avoid": "Do not use it for destructive, minor or unclear actions, or on a screen whose main action is simply tapping the content.",
    "instead": [
      {
        "component": "Button",
        "when": "the action belongs to one card or form, not to the whole screen"
      },
      {
        "component": "FabMenu",
        "when": "the main action splits into a few related choices"
      },
      {
        "component": "IconButton",
        "when": "the action is secondary and can sit in the top bar"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Show at most one Fab per screen, for the action most people come to that screen to do.",
        "source": "https://m1.material.io/components/buttons-floating-action-button.html"
      },
      {
        "kind": "dont",
        "text": "Do not use a Fab for destructive or minor actions such as delete, archive or settings.",
        "source": "https://m1.material.io/components/buttons-floating-action-button.html"
      },
      {
        "kind": "dont",
        "text": "Do not add a Fab to every screen; leave it out when no single action stands above the rest.",
        "source": "https://m1.material.io/components/buttons-floating-action-button.html"
      },
      {
        "kind": "dont",
        "text": "Do not attach a Fab to each item in a list; it acts for the whole screen.",
        "source": "https://m1.material.io/components/buttons-floating-action-button.html"
      },
      {
        "kind": "do",
        "text": "Write `label` as verb plus object (\"Log a workout\"), since it is the spoken name even when only the icon shows.",
        "source": "https://developer.android.com/jetpack/compose/components/fab"
      },
      {
        "kind": "do",
        "text": "Pick an `icon` people already link with the action, such as plus for create, because it may show with no label.",
        "source": "https://developer.android.com/jetpack/compose/components/fab"
      }
    ]
  },
  "link": {
    "use": "Use a link for a piece of text that takes the user to another screen or page.",
    "avoid": "Do not use it for an action that changes or submits something, or as the main action of a screen.",
    "instead": [
      {
        "component": "Button",
        "when": "tapping does something (save, delete, start) instead of going somewhere"
      },
      {
        "component": "ListRow",
        "when": "the whole row opens a screen"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Write link text that names what opens (\"See the class rules\"), so it makes sense when read on its own.",
        "source": "https://www.nngroup.com/articles/better-link-labels/"
      },
      {
        "kind": "dont",
        "text": "Do not use \"Click here\", \"Learn more\" or \"Read more\" as the whole link text.",
        "source": "https://www.nngroup.com/articles/better-link-labels/"
      },
      {
        "kind": "do",
        "text": "Put the most informative words first and drop any word that does not help describe the destination.",
        "source": "https://www.nngroup.com/articles/better-link-labels/"
      },
      {
        "kind": "do",
        "text": "Use the same text for links to the same place and different text for links to different places.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html"
      },
      {
        "kind": "dont",
        "text": "Do not rely on colour alone to mark a link inside a sentence; keep the underline, or reach 3:1 against the text around it.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html"
      },
      {
        "kind": "do",
        "text": "Make the link open exactly what its text promises, with no extra step such as a form in between.",
        "source": "https://www.nngroup.com/articles/better-link-labels/"
      }
    ]
  },
  "rating": {
    "use": "Use it to show a score out of five, or to let people give one, for things like a class or a session.",
    "avoid": "Do not use it for a yes or no opinion, for a precise amount, or as a like button.",
    "instead": [
      {
        "component": "IconToggle",
        "when": "people mark something as a favourite, on or off"
      },
      {
        "component": "Slider",
        "when": "the value is an amount on a wide range"
      },
      {
        "component": "Segmented",
        "when": "the choices are a few named options, not a score"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Show the number of ratings beside an average score (\"4.6 (128)\"); an average alone is not trusted.",
        "source": "https://baymard.com/blog/user-perception-of-product-ratings"
      },
      {
        "kind": "do",
        "text": "Let people rate in place by passing `onChange`, without sending them to a separate screen.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/rating-indicators"
      },
      {
        "kind": "do",
        "text": "Set `label` to what is being rated (\"Rate this class\"), since it is the only name a screen reader hears.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html"
      },
      {
        "kind": "do",
        "text": "Keep the star for scores; use the heart glyph only where its meaning as a score is clear.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/rating-indicators"
      },
      {
        "kind": "dont",
        "text": "Do not change `max` between screens; keep one scale so scores can be compared.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/rating-indicators"
      },
      {
        "kind": "do",
        "text": "Pass whole numbers when the user sets a rating; keep fractions for read-only averages.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/rating-indicators"
      }
    ]
  },
  "number-ticker": {
    "use": "Use it for one number that changes as a result of something the user just did, such as a new total or a streak.",
    "avoid": "Do not use it for numbers that never change on screen or that update on their own all the time.",
    "instead": [
      {
        "component": "Txt",
        "when": "the number does not change while the screen is open"
      },
      {
        "component": "StatTile",
        "when": "the number needs a label and its change shown"
      },
      {
        "component": "Price",
        "when": "the number is an amount of money"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Animate only a number that changes because of a user action; show a static number as plain text.",
        "source": "https://www.nngroup.com/articles/animation-duration/"
      },
      {
        "kind": "dont",
        "text": "Do not use it for values that keep updating by themselves, such as a timer; each change is announced.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html"
      },
      {
        "kind": "do",
        "text": "Pass `format` so the unit is part of the text (\"1,640 kg\"); the whole string is what gets announced.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html"
      },
      {
        "kind": "do",
        "text": "Use at most one ticker per result, so a single action does not set several numbers moving.",
        "source": "https://www.nngroup.com/articles/animation-duration/"
      },
      {
        "kind": "do",
        "text": "Make `format` round to the precision you show, so the count does not flicker through decimals.",
        "source": "https://www.nngroup.com/articles/animation-duration/"
      },
      {
        "kind": "dont",
        "text": "Do not use the count to delay a result people are waiting for; the final value should be readable at once.",
        "source": "https://www.nngroup.com/articles/animation-duration/"
      }
    ]
  },
  "number-stepper": {
    "use": "Use it for a small count that people nudge up or down a few steps from a sensible starting value, such as guests, reps or sets.",
    "avoid": "Do not use it for wide ranges or exact values people already know, such as age, price or a body weight far from the default.",
    "instead": [
      {
        "component": "Slider",
        "when": "the range is wide and the exact value matters less than the rough position"
      },
      {
        "component": "TextField",
        "when": "people know the exact number and typing it is quicker than tapping"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Start `value` at the most common answer (1 guest, 2 diners), so most people tap once or not at all.",
        "source": "https://www.nngroup.com/articles/input-steppers/"
      },
      {
        "kind": "dont",
        "text": "Do not use a stepper when reaching a likely value takes many taps; use a slider or a typed field.",
        "source": "https://www.nngroup.com/articles/input-steppers/",
        "checkedBy": "wide-range-slides"
      },
      {
        "kind": "do",
        "text": "Set `min` and `max` to the real limits, so minus and plus grey out when a limit is reached.",
        "source": "https://www.nngroup.com/articles/input-steppers/",
        "checkedBy": "use-stepper-limits"
      },
      {
        "kind": "do",
        "text": "Keep `step` at 1 unless the task needs another (2.5 kg plates), and name the unit in `unit`.",
        "source": "https://www.nngroup.com/articles/input-steppers/"
      },
      {
        "kind": "do",
        "text": "Write `label` as the thing counted (\"Guests\", \"Weight\"), since each button reads it out as its name.",
        "source": "https://www.nngroup.com/articles/input-steppers/"
      },
      {
        "kind": "dont",
        "text": "Do not set `labelHidden` unless the row beside the stepper already names what it counts.",
        "source": "https://www.nngroup.com/articles/input-steppers/",
        "checkedBy": "field-label"
      }
    ]
  },
  "otp-input": {
    "use": "Use it to ask for a short numeric code that was just sent by text message or email.",
    "avoid": "Do not use it for passwords, PINs people choose themselves, or codes that contain letters.",
    "instead": [
      {
        "component": "TextField",
        "when": "the code has letters, varies in length, or is a password"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Set `length` to the exact number of digits you send, and say that number in the message and in `error`.",
        "source": "https://design-system.service.gov.uk/patterns/confirm-a-phone-number/"
      },
      {
        "kind": "do",
        "text": "Write `label` so it says where the code is: \"Code from the text message\", not \"Code\".",
        "source": "https://design-system.service.gov.uk/patterns/confirm-a-phone-number/"
      },
      {
        "kind": "do",
        "text": "Write `error` as what is wrong and what to do: \"The code must be 6 numbers\", \"That code has expired. We sent a new one\".",
        "source": "https://design-system.service.gov.uk/patterns/confirm-a-phone-number/"
      },
      {
        "kind": "do",
        "text": "Put a way to get a new code next to the field (\"Not received a text message?\").",
        "source": "https://design-system.service.gov.uk/patterns/confirm-a-phone-number/"
      },
      {
        "kind": "dont",
        "text": "Do not wrap it in anything that blocks paste or autofill; nobody should have to retype a code by hand.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html"
      }
    ]
  },
  "select": {
    "use": "Use it to pick one option from a list too long to show on the page, about six to fifteen options.",
    "avoid": "Do not use it for five options or fewer, for choosing several things, or for values people can type faster than they can find.",
    "instead": [
      {
        "component": "RadioGroup",
        "when": "there are five options or fewer and they fit on the page"
      },
      {
        "component": "Combobox",
        "when": "the list is long and people know what they are looking for"
      },
      {
        "component": "ChipGroup",
        "when": "people may choose more than one"
      }
    ],
    "rules": [
      {
        "kind": "dont",
        "text": "Do not hide five options or fewer in a Select; show them as radio buttons or a segmented control.",
        "source": "https://www.nngroup.com/articles/listbox-dropdown/",
        "checkedBy": "few-options-visible"
      },
      {
        "kind": "do",
        "text": "Order `options` in a way people can predict: most common first, alphabetical, or in number or date order.",
        "source": "https://www.nngroup.com/articles/listbox-dropdown/"
      },
      {
        "kind": "do",
        "text": "Preselect `value` when one answer suits most people; leave it null only when there is no fair default.",
        "source": "https://www.nngroup.com/articles/listbox-dropdown/"
      },
      {
        "kind": "dont",
        "text": "Do not use a Select for things people know by heart, such as a birth year or a country; let them type.",
        "source": "https://www.nngroup.com/articles/drop-down-menus/"
      },
      {
        "kind": "dont",
        "text": "Do not make the options of one Select depend on another Select on the same screen.",
        "source": "https://www.nngroup.com/articles/drop-down-menus/"
      },
      {
        "kind": "do",
        "text": "Write `label` as the question's noun (\"Main goal\"); it stays visible as the sheet title while the list is open.",
        "source": "https://www.nngroup.com/articles/drop-down-menus/",
        "checkedBy": "field-label"
      }
    ]
  },
  "chip-group": {
    "use": "Use it to let people narrow a list by switching a handful of short filters on and off, with the result showing at once.",
    "avoid": "Do not use it for settings, for actions, or for more options than fit in a line or two.",
    "instead": [
      {
        "component": "Checkbox",
        "when": "there are more than about eight choices, or the labels are longer than two words"
      },
      {
        "component": "Segmented",
        "when": "exactly one of two to five options is always on and it switches the view"
      },
      {
        "component": "Switch",
        "when": "the choice is a setting that turns something on or off"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use chips to refine the content shown beside them; each chip turns one filter on or off.",
        "source": "https://developer.android.com/develop/ui/compose/components/chip"
      },
      {
        "kind": "dont",
        "text": "Do not show more than about eight chips; a longer set of choices reads better as a list of checkboxes.",
        "source": "https://www.nngroup.com/articles/listbox-dropdown/",
        "checkedBy": "chip-wall"
      },
      {
        "kind": "dont",
        "text": "Do not use a chip for a setting that is saved; use a switch or a checkbox.",
        "source": "https://developer.android.com/develop/ui/compose/components/chip",
        "checkedBy": "settings-switch"
      },
      {
        "kind": "do",
        "text": "Set `single` when only one choice can hold, so the chips read out as radio buttons and a tap replaces the choice.",
        "source": "https://www.nngroup.com/articles/listbox-dropdown/"
      },
      {
        "kind": "do",
        "text": "Order chips by how often they are used or in their natural order (sizes, times), not at random.",
        "source": "https://www.nngroup.com/articles/listbox-dropdown/"
      }
    ]
  },
  "avatar-group": {
    "use": "Use it to show at a glance who is in something, such as a class, a squad or a shared plan.",
    "avoid": "Do not use it when people need to read every name, pick a person, or see each person's status.",
    "instead": [
      {
        "component": "Avatar",
        "when": "there is one person"
      },
      {
        "component": "List",
        "when": "every person must be named, tapped or shown with a status"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep `max` at 5 or fewer faces; the rest are counted, not drawn.",
        "source": "https://fluent2.microsoft.design/components/web/react/core/avatargroup/usage",
        "checkedBy": "use-avatars-max"
      },
      {
        "kind": "do",
        "text": "Pass every person in `names`, not only the ones shown, so the count and the spoken list are exact.",
        "source": "https://fluent2.microsoft.design/components/web/react/core/avatargroup/usage"
      },
      {
        "kind": "do",
        "text": "Use full names (\"Alex Moreno\"); they make the initials and are read out as the group's description.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html"
      },
      {
        "kind": "do",
        "text": "Put the same people in a List one tap away when the group is long; nobody can read names off initials.",
        "source": "https://fluent2.microsoft.design/components/web/react/core/avatargroup/usage"
      },
      {
        "kind": "dont",
        "text": "Do not use the group as the only place a fact is shown, such as who booked or who is the coach.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html"
      }
    ]
  },
  "calendar": {
    "use": "Use it to pick a day close to today when seeing the weekday and which days are busy helps, such as booking a class.",
    "avoid": "Do not use it for dates people know by heart or dates far from today, such as a date of birth.",
    "instead": [
      {
        "component": "TextField",
        "when": "the date is known and far away, such as a birth date or an expiry date"
      },
      {
        "component": "WeekStrip",
        "when": "the choice is among the next few days only"
      },
      {
        "component": "ChipGroup",
        "when": "only a handful of dates are on offer"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Use a calendar for dates within about a year of today; beyond that, let people type the date.",
        "source": "https://www.nngroup.com/articles/date-input/"
      },
      {
        "kind": "dont",
        "text": "Do not ask for a date of birth or another memorised date with a calendar.",
        "source": "https://design-system.service.gov.uk/components/date-input/"
      },
      {
        "kind": "do",
        "text": "Ask for a date once; carry the chosen day forward instead of showing the calendar again later in the flow.",
        "source": "https://www.nngroup.com/articles/date-input/"
      },
      {
        "kind": "do",
        "text": "When only a few dates are valid, list those dates instead of showing a whole month.",
        "source": "https://www.nngroup.com/articles/date-input/"
      },
      {
        "kind": "do",
        "text": "Explain what a dot from `marks` means in text near the calendar (\"Days with classes\"); a dot alone says nothing.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html"
      },
      {
        "kind": "do",
        "text": "Show the calendar on the page or right under its field, not on a separate screen.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/pickers"
      }
    ]
  },
  "action-sheet": {
    "use": "Use it to offer a few choices that follow from something the person just did to one item, such as tapping Cancel on a draft.",
    "avoid": "Do not use it for navigation, for settings, or to tell people about a problem they did not cause.",
    "instead": [
      {
        "component": "Menu",
        "when": "the person opens the list of actions themselves from a \"more\" button"
      },
      {
        "component": "Dialog",
        "when": "you only need a yes or no before a risky action, or must report a problem"
      },
      {
        "component": "Sheet",
        "when": "the content is a form or more than a list of actions"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep `actions` few enough that the sheet never scrolls; move the rest to the item's own screen.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/action-sheets",
        "checkedBy": "use-action-sheet"
      },
      {
        "kind": "do",
        "text": "Mark an action that deletes or discards with `destructive` and list it first, where it is noticed.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/action-sheets"
      },
      {
        "kind": "do",
        "text": "Keep `title` to one line that names the thing acted on (\"Leg day\"), not a question or a sentence.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/action-sheets"
      },
      {
        "kind": "do",
        "text": "Label each action with a verb that says the outcome (\"Delete draft\", \"Save draft\"), never \"OK\" or \"Yes\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/menus"
      },
      {
        "kind": "dont",
        "text": "Do not open an action sheet unless the person asked for it by acting; it interrupts the task.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/action-sheets"
      },
      {
        "kind": "dont",
        "text": "Do not rename `cancel` to something that acts; it must close the sheet and change nothing.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/action-sheets",
        "checkedBy": "platform-action-sheet"
      }
    ]
  },
  "side-nav": {
    "use": "Use it on wide screens to move between many pages that fall into a few groups, such as docs or a dashboard.",
    "avoid": "Do not use it on a phone or for five sections or fewer, where a tab bar leaves more room for content.",
    "instead": [
      {
        "component": "TabBar",
        "when": "the app has two to five main sections, or the screen is narrow"
      },
      {
        "component": "NavRail",
        "when": "a wide screen has a few top level sections that need icons, not a long list"
      },
      {
        "component": "Tabs",
        "when": "the pages are a few views of one thing"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep it to two levels: `groups` and their items. Deeper pages belong on the page itself.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/sidebars"
      },
      {
        "kind": "do",
        "text": "Give each group a short `title` of one to three words, and leave out words like \"the\" and \"all\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/sidebars"
      },
      {
        "kind": "do",
        "text": "Reach for a tab bar first; choose a side menu only when there are more areas than a tab bar holds.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/sidebars"
      },
      {
        "kind": "dont",
        "text": "Do not put the most important page or action last in a long menu; it can fall below the screen edge.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/sidebars"
      },
      {
        "kind": "do",
        "text": "Give each side menu on a screen its own `label` (\"Docs\", \"Account\"), so the landmarks can be told apart.",
        "source": "https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/navigation.html"
      },
      {
        "kind": "do",
        "text": "Set `value` to the open page on every page, so the current entry is marked and read out as selected.",
        "source": "https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/navigation.html",
        "checkedBy": "nav-current-marked"
      }
    ]
  },
  "page-index": {
    "use": "Use it for a set of long reading pages that belong together, such as docs, a handbook or a help area.",
    "avoid": "Do not use it for steps people must finish in order, or for a handful of short pages.",
    "instead": [
      {
        "component": "SideNav",
        "when": "you need only the menu, without sections or a pager"
      },
      {
        "component": "StepIndicator",
        "when": "the pages are steps of one task, such as a form"
      },
      {
        "component": "Tabs",
        "when": "there are a few short pages on one topic"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Make each `sections` label match its heading on the page word for word.",
        "source": "https://www.nngroup.com/articles/table-of-contents/"
      },
      {
        "kind": "do",
        "text": "List every heading of the page in `sections`, including the first; never only the lower ones.",
        "source": "https://www.nngroup.com/articles/table-of-contents/"
      },
      {
        "kind": "do",
        "text": "Keep headings short, so the \"On this page\" list can be scanned and does not wrap.",
        "source": "https://www.nngroup.com/articles/table-of-contents/"
      },
      {
        "kind": "do",
        "text": "Set `prev` and `next` labels to the titles of those pages, not a bare \"Previous\" and \"Next\".",
        "source": "https://design-system.service.gov.uk/components/pagination/"
      },
      {
        "kind": "dont",
        "text": "Do not split one piece of content over several pages unless it gets easier to use or faster to load.",
        "source": "https://design-system.service.gov.uk/components/pagination/"
      },
      {
        "kind": "dont",
        "text": "Do not use the pager for a form or checkout; use a Continue button and a back link.",
        "source": "https://design-system.service.gov.uk/components/pagination/"
      }
    ]
  },
  "menu": {
    "use": "Use it to tuck the less used actions for one item or screen behind a \"more\" button.",
    "avoid": "Do not use it to hide the main action of a screen, to navigate between sections, or to pick a value in a form.",
    "instead": [
      {
        "component": "Button",
        "when": "the action is the main one on the screen and should stay visible"
      },
      {
        "component": "Select",
        "when": "the list is a set of values to choose from, not actions"
      },
      {
        "component": "ActionSheet",
        "when": "the choices follow from an action the person just took, such as confirming a delete"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Start each item `label` with a verb that says what it does: \"Share\", \"Add to calendar\", \"Cancel booking\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/menus"
      },
      {
        "kind": "do",
        "text": "List the most used items first; people read a menu from the top and stop when they find theirs.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/menus"
      },
      {
        "kind": "do",
        "text": "Give every item an `icon` or give none; do not mix items with and without icons in one menu.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/menus",
        "checkedBy": "use-menu-icons"
      },
      {
        "kind": "dont",
        "text": "Do not add an `icon` that does not clearly show the action; a wrong icon is worse than no icon.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/menus"
      },
      {
        "kind": "do",
        "text": "Keep the menu short enough to read at a glance; split a long one or move items onto the screen.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/menus"
      },
      {
        "kind": "do",
        "text": "Write the trigger `label` as what the menu is about (\"Class options\"), not \"More\" or \"Menu\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/menus",
        "checkedBy": "a11y-name"
      }
    ]
  },
  "fab-menu": {
    "use": "Use it when the main thing to do on a screen comes in two to six closely related kinds, such as logging a workout, a meal or a check-in.",
    "avoid": "Do not use it for a single action, for unrelated actions, or for destructive or rarely used ones.",
    "instead": [
      {
        "component": "Fab",
        "when": "the screen has one main action"
      },
      {
        "component": "Menu",
        "when": "the actions are secondary or apply to one item, not the whole screen"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Give `actions` two to six entries; with one, use a Fab, and with more, move some to a Menu.",
        "source": "https://developer.android.com/develop/ui/compose/components/fab-menu",
        "checkedBy": "use-fab-menu-count"
      },
      {
        "kind": "do",
        "text": "Keep every action a variant of the one thing `label` names (Log: Workout, Meal, Check-in).",
        "source": "https://developer.android.com/develop/ui/compose/components/fab-menu"
      },
      {
        "kind": "dont",
        "text": "Do not stack several small floating buttons or a speed dial beside it; the FAB menu replaces them.",
        "source": "https://developer.android.com/develop/ui/compose/components/fab-menu"
      },
      {
        "kind": "dont",
        "text": "Do not pair a FAB menu with an extended (labelled) main button.",
        "source": "https://developer.android.com/develop/ui/compose/components/fab-menu"
      },
      {
        "kind": "do",
        "text": "Keep action labels to one or two words that complete the main label: \"Workout\", not \"Log a new workout\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/menus"
      }
    ]
  },
  "time-picker": {
    "use": "Use it to ask for a time of day, such as a class start or a reminder.",
    "avoid": "Do not use it for a length of time, or when only a few fixed times can be chosen and they are not passed as `slots`.",
    "instead": [
      {
        "component": "NumberStepper",
        "when": "you are asking how long, in minutes or rounds, not when"
      },
      {
        "component": "Select",
        "when": "the times on offer are a long fixed list with labels"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Pass `slots` when only certain times can be booked, so people choose from what exists.",
        "source": "https://www.nngroup.com/articles/date-input/"
      },
      {
        "kind": "do",
        "text": "Keep `slots` in clock order and to about ten; split a longer day into morning, afternoon and evening.",
        "source": "https://www.nngroup.com/articles/date-input/",
        "checkedBy": "use-time-slots"
      },
      {
        "kind": "do",
        "text": "Offer minutes in steps that divide an hour (5, 15, 30) when the exact minute does not matter.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/pickers"
      },
      {
        "kind": "do",
        "text": "Show the picker in the page or right under its field, not on a separate screen.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/pickers",
        "checkedBy": "typed-time-inline"
      },
      {
        "kind": "do",
        "text": "Write `label` as what the time is for (\"Reminder time\", \"Class starts\"), not \"Time\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/pickers",
        "checkedBy": "field-label"
      },
      {
        "kind": "do",
        "text": "For a typed time, say in the error what is wrong and the format expected (\"Enter a time like 18:30\").",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html"
      }
    ]
  },
  "refresh": {
    "use": "Use it on a list or feed that changes on the server, so people can pull down to fetch the newest content.",
    "avoid": "Do not use it on forms, on content that updates by itself, or on screens that never change.",
    "instead": [
      {
        "component": "Button",
        "when": "reloading is the main way forward, such as \"Try again\" after an error"
      },
      {
        "component": "Skeleton",
        "when": "the screen is loading for the first time and no pull started it"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Also offer a visible reload control, such as a \"Refresh\" item in a Menu, that calls the same `onRefresh`.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html"
      },
      {
        "kind": "do",
        "text": "Set `refreshing` to true when a reload starts from a button too, so the same spinner shows.",
        "source": "https://developer.android.com/develop/ui/views/touch-and-input/swipe/respond-refresh-request"
      },
      {
        "kind": "do",
        "text": "Set `refreshing` back to false as soon as the load ends, whether it worked or failed.",
        "source": "https://developer.android.com/develop/ui/views/touch-and-input/swipe/respond-refresh-request"
      }
    ]
  },
  "swipe-row": {
    "use": "Use it as a shortcut for one or two frequent actions on a list row, mainly removing or archiving it.",
    "avoid": "Do not use it as the only way to reach an action, or on rows inside something that already swipes sideways.",
    "instead": [
      {
        "component": "Menu",
        "when": "the row has more than two actions or they are not worth a gesture"
      },
      {
        "component": "ListRow",
        "when": "the row only opens a detail screen"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Offer every swipe action again in a visible place, such as a Menu on the row or on its detail screen.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html"
      },
      {
        "kind": "do",
        "text": "Keep swipe actions to what people expect behind a swipe: Delete, Remove, Archive.",
        "source": "https://www.nngroup.com/articles/contextual-swipe/"
      },
      {
        "kind": "do",
        "text": "After a `destructive` action runs, ask to confirm or show a Snackbar with Undo.",
        "source": "https://www.nngroup.com/articles/contextual-swipe/"
      },
      {
        "kind": "do",
        "text": "Give the same `actions` in the same order to every row of a list, whatever the row's state.",
        "source": "https://www.nngroup.com/articles/contextual-swipe/"
      },
      {
        "kind": "dont",
        "text": "Do not put swipe rows inside a carousel, pager or tabs that also swipe sideways.",
        "source": "https://www.nngroup.com/articles/contextual-swipe/"
      }
    ]
  },
  "chat": {
    "use": "Use it to show a back and forth conversation between the person and one other party, such as a coach or an assistant.",
    "avoid": "Do not use it for notifications, comments under content, or a history of events.",
    "instead": [
      {
        "component": "Timeline",
        "when": "the entries are events over time, not messages between two parties"
      },
      {
        "component": "List",
        "when": "you are listing conversations to open, not showing one"
      },
      {
        "component": "Banner",
        "when": "it is a single message from the system"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Give every message from the other side a `name`, so each turn is shown and read out with who said it.",
        "source": "https://carbondesignsystem.com/community/patterns/chatbot/usage",
        "checkedBy": "chat-plain-needs-sender"
      },
      {
        "kind": "do",
        "text": "When the other side is a bot, say so in its first message along with what it can help with.",
        "source": "https://carbondesignsystem.com/community/patterns/chatbot/usage"
      },
      {
        "kind": "do",
        "text": "Keep messages short; put long detail behind an Accordion or on its own screen instead of one tall bubble.",
        "source": "https://www.nngroup.com/articles/ai-chatbots-design-guidelines/"
      },
      {
        "kind": "dont",
        "text": "Do not jump to the end of a long new reply; keep its first line in view so people read from the start.",
        "source": "https://www.nngroup.com/articles/ai-chatbots-design-guidelines/"
      },
      {
        "kind": "do",
        "text": "Write `label` as who the talk is with (\"Chat with Coach Sam\"), so the log region is named.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html",
        "checkedBy": "a11y-name"
      },
      {
        "kind": "dont",
        "text": "Do not move focus to a new message; the log announces it while the person keeps typing.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html"
      }
    ]
  },
  "carousel": {
    "use": "Use it to let people swipe through a few similar cards or photos, one at a time, when seeing them all is optional.",
    "avoid": "Do not put anything people must see or act on in a later page, because most people never swipe that far.",
    "instead": [
      {
        "component": "Shelf",
        "when": "the cards are a browsable row that scrolls freely instead of snapping one page at a time"
      },
      {
        "component": "PhotoHero",
        "when": "there is one image or message that matters most"
      },
      {
        "component": "List",
        "when": "people need to compare or scan all the items"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Pass at most 5 `items`; people rarely go past the first few and longer sets are hard to revisit.",
        "source": "https://www.nngroup.com/articles/designing-effective-carousels/",
        "checkedBy": "use-carousel-count"
      },
      {
        "kind": "dont",
        "text": "Do not make the carousel advance by itself; this component only moves when swiped, so do not add a timer around it.",
        "source": "https://www.nngroup.com/articles/designing-effective-carousels/"
      },
      {
        "kind": "do",
        "text": "Repeat anything important from a later page elsewhere on the screen, so it is not lost to people who never swipe.",
        "source": "https://www.nngroup.com/articles/designing-effective-carousels/"
      },
      {
        "kind": "do",
        "text": "Keep each page to one image and a short line of text; do not pack dense content into a page.",
        "source": "https://www.nngroup.com/articles/designing-effective-carousels/"
      },
      {
        "kind": "do",
        "text": "Make `label` name the set (\"Coaches\"), not the widget (\"Carousel\"), so the region is announced by its content.",
        "source": "https://www.w3.org/WAI/tutorials/carousels/"
      },
      {
        "kind": "do",
        "text": "Give every page a route by keyboard and screen reader to its content, for example a pressable card inside `renderItem`.",
        "source": "https://www.w3.org/WAI/tutorials/carousels/"
      }
    ]
  },
  "table": {
    "use": "Use it to show records that share the same fields, so people can find a row and compare values down a column.",
    "avoid": "Do not use it to lay out a screen, or for a simple list where each item has one or two facts.",
    "instead": [
      {
        "component": "ListGroup",
        "when": "each item has a title and one or two details and nobody compares columns"
      },
      {
        "component": "StatTile",
        "when": "there are only a few headline numbers"
      },
      {
        "component": "Breakdown",
        "when": "the rows are parts of one whole"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Put a name people recognise in the first column (member name, not a generated id); it titles each card on narrow screens.",
        "source": "https://www.nngroup.com/articles/data-tables/"
      },
      {
        "kind": "do",
        "text": "Order `columns` by importance and keep related columns next to each other.",
        "source": "https://www.nngroup.com/articles/data-tables/"
      },
      {
        "kind": "do",
        "text": "Set `maxHeight` on a table taller than the screen so the header row stays in view while rows scroll.",
        "source": "https://www.nngroup.com/articles/data-tables/"
      },
      {
        "kind": "do",
        "text": "Mark number columns `numeric: true` so they line up at the end in tabular figures and are easy to compare.",
        "source": "https://www.nngroup.com/articles/data-tables/"
      },
      {
        "kind": "do",
        "text": "Make `label` state what the table holds (\"Members\", \"Payments this month\"); it is the table's caption for screen readers.",
        "source": "https://www.w3.org/WAI/tutorials/tables/"
      },
      {
        "kind": "dont",
        "text": "Do not use DataTable to line things up on a page; table roles tell screen readers the content is data.",
        "source": "https://www.w3.org/WAI/tutorials/tables/"
      }
    ]
  },
  "command": {
    "use": "Use it as a quick way for frequent users to jump to any page or run any action by typing its name.",
    "avoid": "Do not make it the only way to reach a page or action, and do not use it to pick a value in a form.",
    "instead": [
      {
        "component": "Combobox",
        "when": "the person is choosing a value for a field"
      },
      {
        "component": "SearchField",
        "when": "the person is searching content, not pages and actions"
      },
      {
        "component": "Menu",
        "when": "there are only a few actions and they belong to one thing on screen"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Give every command another visible route (a menu item, a button, a nav entry); the palette is a shortcut, not the feature.",
        "source": "https://www.nngroup.com/articles/ui-accelerators/"
      },
      {
        "kind": "do",
        "text": "Show a visible way to open the palette, such as a search button, since a keyboard shortcut is hidden and absent on touch.",
        "source": "https://www.nngroup.com/articles/ui-accelerators/"
      },
      {
        "kind": "do",
        "text": "Write each command `label` as a clear name people would type: the page name (\"Members\") or verb and object (\"New class\").",
        "source": "https://code.visualstudio.com/api/ux-guidelines/command-palette"
      },
      {
        "kind": "do",
        "text": "Set `group` on related commands so they sit under one title (\"Pages\", \"Actions\"), and reuse the same few group names.",
        "source": "https://code.visualstudio.com/api/ux-guidelines/command-palette"
      },
      {
        "kind": "dont",
        "text": "Do not put emoji in command labels; use the `icon` prop for a visual cue.",
        "source": "https://code.visualstudio.com/api/ux-guidelines/command-palette",
        "checkedBy": "use-command-emoji"
      },
      {
        "kind": "dont",
        "text": "Do not bind the open shortcut to a key the platform already uses, such as copy, paste or find.",
        "source": "https://www.nngroup.com/articles/ui-accelerators/"
      }
    ]
  },
  "nav-rail": {
    "use": "Use it for the app's 3 to 7 main sections on tablets and wider windows, in place of the bottom tab bar.",
    "avoid": "Do not use it on a phone, for actions, or for secondary pages inside a section.",
    "instead": [
      {
        "component": "TabBar",
        "when": "the window is phone width"
      },
      {
        "component": "SideNav",
        "when": "there are more than 7 destinations or they need groups"
      },
      {
        "component": "AppNav",
        "when": "you want the library to pick tab bar, rail or side menu for the platform and width"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Pass 3 to 7 `items`; with fewer than 3 use tabs, with more than 7 use a side menu.",
        "source": "https://m3.material.io/components/navigation-rail/guidelines",
        "checkedBy": "use-rail-count"
      },
      {
        "kind": "do",
        "text": "Use the rail only on medium and wider windows; on a compact phone window use the tab bar.",
        "source": "https://www.sap.com/design-system/fiori-design-android/v26-4/components/m3-standard-components/navigation-rail/usage"
      },
      {
        "kind": "do",
        "text": "Give every item both an `icon` and a short `label` of one or two words; do not rely on the icon alone.",
        "source": "https://www.sap.com/design-system/fiori-design-android/v26-4/components/m3-standard-components/navigation-rail/usage"
      },
      {
        "kind": "do",
        "text": "Keep the rail in the same place with the same items on every top-level screen.",
        "source": "https://www.sap.com/design-system/fiori-design-android/v26-4/components/m3-standard-components/navigation-rail/usage"
      },
      {
        "kind": "dont",
        "text": "Do not put actions (Add, Share) in `items`; items are destinations, and the one main action goes in `action`.",
        "source": "https://m3.material.io/components/navigation-rail/guidelines"
      },
      {
        "kind": "do",
        "text": "List only top-level destinations that must be reachable from anywhere in the app.",
        "source": "https://developer.android.com/develop/ui/compose/components/navigation-rail"
      }
    ]
  },
  "tooltip": {
    "use": "Use it to add a short optional hint to a control, most often to name an icon button.",
    "avoid": "Do not use it for anything people need in order to finish the task, or for content with links or buttons.",
    "instead": [
      {
        "component": "Field",
        "when": "the hint is an instruction or requirement for an input; show it under the field"
      },
      {
        "component": "Banner",
        "when": "the message is important and must stay visible"
      },
      {
        "component": "Sheet",
        "when": "the explanation is long or contains links or actions"
      }
    ],
    "rules": [
      {
        "kind": "dont",
        "text": "Do not put instructions, field requirements or errors in `label`; a tooltip disappears, so task-critical text stays on screen.",
        "source": "https://www.nngroup.com/articles/tooltip-guidelines/"
      },
      {
        "kind": "do",
        "text": "Keep `label` to a few words on one line; it is cut after one line.",
        "source": "https://www.nngroup.com/articles/tooltip-guidelines/",
        "checkedBy": "use-tooltip-length"
      },
      {
        "kind": "dont",
        "text": "Do not repeat the visible text of the control in `label`; if there is nothing useful to add, leave the tooltip out.",
        "source": "https://www.nngroup.com/articles/tooltip-guidelines/"
      },
      {
        "kind": "do",
        "text": "Wrap a focusable control (IconButton, Button), not plain text, so keyboard users get the hint on focus as well as hover.",
        "source": "https://www.nngroup.com/articles/tooltip-guidelines/"
      },
      {
        "kind": "do",
        "text": "Use tooltips the same way across the app, for example on every icon-only button in a toolbar, not on a few.",
        "source": "https://www.nngroup.com/articles/tooltip-guidelines/"
      },
      {
        "kind": "dont",
        "text": "Do not place a tooltip where it would cover content people need while reading it; it cannot be dismissed without moving away.",
        "source": "https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html"
      }
    ]
  },
  "toggle": {
    "use": "Use it for a single on or off state on one item that takes effect at once, such as save, follow or mute.",
    "avoid": "Do not use it for a one-off action, for a setting in a form, or to choose between several options.",
    "instead": [
      {
        "component": "IconButton",
        "when": "pressing it does something once and leaves no state behind"
      },
      {
        "component": "Switch",
        "when": "it is a setting in a list or form and has room for a text label"
      },
      {
        "component": "Segmented",
        "when": "the person picks one of several options"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep `label` the same in both states and name the thing it toggles (\"Mute\", \"Save class\"); the pressed state is announced for you.",
        "source": "https://www.w3.org/WAI/ARIA/apg/patterns/button/"
      },
      {
        "kind": "dont",
        "text": "Do not swap `label` between \"Mute\" and \"Unmute\" while also reporting pressed; that reads as \"Unmute, pressed\".",
        "source": "https://www.w3.org/WAI/ARIA/apg/patterns/button/"
      },
      {
        "kind": "do",
        "text": "Use only for two states; for an action that runs once (share, delete) use IconButton.",
        "source": "https://www.w3.org/WAI/ARIA/apg/patterns/button/"
      },
      {
        "kind": "do",
        "text": "Pick an icon people already know for the state (heart, bookmark, bell) and add a Tooltip if it could be misread.",
        "source": "https://www.nngroup.com/articles/tooltip-guidelines/"
      }
    ]
  },
  "breadcrumb": {
    "use": "Use it on pages three or more levels deep, to show where the page sits and let people step up a level.",
    "avoid": "Do not use it on flat apps with one or two levels, in step-by-step flows, or as the only navigation.",
    "instead": [
      {
        "component": "BackButton",
        "when": "a phone screen only needs to go up one level"
      },
      {
        "component": "StepIndicator",
        "when": "the trail would show steps in a linear flow"
      },
      {
        "component": "SideNav",
        "when": "people need to move between sections, not up the hierarchy"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "List the page's place in the site structure, from the top level down; never the pages the person happened to visit.",
        "source": "https://www.nngroup.com/articles/breadcrumbs/"
      },
      {
        "kind": "do",
        "text": "Put the current page last and give it no `onPress`; every earlier item gets an `onPress` that opens a real page.",
        "source": "https://www.nngroup.com/articles/breadcrumbs/",
        "checkedBy": "use-breadcrumb-trail"
      },
      {
        "kind": "dont",
        "text": "Do not include category names that have no page of their own.",
        "source": "https://www.nngroup.com/articles/breadcrumbs/"
      },
      {
        "kind": "do",
        "text": "Start the trail at the top level (Home or the section root) and use each page's own title as its `label`.",
        "source": "https://www.nngroup.com/articles/breadcrumbs/"
      },
      {
        "kind": "do",
        "text": "On a phone pass only the last one or two levels, so the trail stays on one line.",
        "source": "https://www.nngroup.com/articles/breadcrumbs/"
      },
      {
        "kind": "dont",
        "text": "Do not drop the main navigation because a breadcrumb is present; it adds to navigation, it does not replace it.",
        "source": "https://www.nngroup.com/articles/breadcrumbs/"
      }
    ]
  },
  "pagination": {
    "use": "Use it to split a long list or table into pages when showing everything at once would be slow or overwhelming.",
    "avoid": "Do not use it for steps in a form or flow, or when everything fits on one page.",
    "instead": [
      {
        "component": "StepIndicator",
        "when": "the pages are steps of one task"
      },
      {
        "component": "Button",
        "when": "a linear journey needs Continue and Back"
      },
      {
        "component": "Carousel",
        "when": "people swipe through a few cards"
      }
    ],
    "rules": [
      {
        "kind": "dont",
        "text": "Do not render Pagination when `count` is 1.",
        "source": "https://design-system.service.gov.uk/components/pagination/",
        "checkedBy": "use-pagination"
      },
      {
        "kind": "dont",
        "text": "Do not use it to move through a form or other linear journey; use a Continue button and a back link.",
        "source": "https://design-system.service.gov.uk/components/pagination/"
      },
      {
        "kind": "do",
        "text": "Split into pages only when it makes the list faster or easier to use, and most people need only the first page or two.",
        "source": "https://design-system.service.gov.uk/components/pagination/"
      },
      {
        "kind": "do",
        "text": "Say the page in the screen title too (\"Members, page 2 of 9\"), so people know the content changed.",
        "source": "https://design-system.service.gov.uk/components/pagination/"
      },
      {
        "kind": "do",
        "text": "If the list shrinks and `page` is past `count`, send people back to page 1.",
        "source": "https://design-system.service.gov.uk/components/pagination/"
      }
    ]
  },
  "button-group": {
    "use": "Use it for two or three related actions of equal weight that act on the same thing, such as player or toolbar controls.",
    "avoid": "Do not use it to choose between options, to navigate, or to hold the screen's main action.",
    "instead": [
      {
        "component": "Segmented",
        "when": "the buttons select one option and it stays selected"
      },
      {
        "component": "Menu",
        "when": "there are more than three actions"
      },
      {
        "component": "Button",
        "when": "one action is the main one and needs `kind=\"primary\"`"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Pass 2 or 3 `buttons`; move further actions into a Menu.",
        "source": "https://carbondesignsystem.com/components/button/usage/",
        "checkedBy": "use-button-group"
      },
      {
        "kind": "do",
        "text": "Write each button `label` as a verb or verb and noun (\"Pause\", \"Skip set\"), in sentence case.",
        "source": "https://carbondesignsystem.com/components/button/usage/"
      },
      {
        "kind": "do",
        "text": "Keep labels short and of similar length so the buttons look like one set.",
        "source": "https://carbondesignsystem.com/components/button/usage/"
      },
      {
        "kind": "dont",
        "text": "Do not put the screen's main action in the group; every button here is secondary, so the main one stands outside as a primary Button.",
        "source": "https://carbondesignsystem.com/components/button/usage/"
      }
    ]
  },
  "combobox": {
    "use": "Use it to pick one or several values from a long list by typing part of the name.",
    "avoid": "Do not use it for short lists, for free text, or for searching content.",
    "instead": [
      {
        "component": "RadioGroup",
        "when": "there are 5 or fewer options and one is picked; keep them all visible"
      },
      {
        "component": "Select",
        "when": "there are roughly 6 to 15 options and no need to type"
      },
      {
        "component": "SearchField",
        "when": "any text is allowed and nothing is picked from a set list"
      }
    ],
    "rules": [
      {
        "kind": "dont",
        "text": "Do not use a combobox for 5 or fewer options; show them all as radios or checkboxes.",
        "source": "https://www.nngroup.com/articles/listbox-dropdown/",
        "checkedBy": "few-options-visible"
      },
      {
        "kind": "do",
        "text": "Use it when the list is long (more than about 15) and people know the name of what they want.",
        "source": "https://www.nngroup.com/articles/listbox-dropdown/",
        "checkedBy": "use-combobox-few"
      },
      {
        "kind": "do",
        "text": "Use it only when the value must come from `options`; for free text use a text field.",
        "source": "https://www.w3.org/WAI/ARIA/apg/patterns/combobox/"
      },
      {
        "kind": "do",
        "text": "Give it a visible `label` naming what is chosen (\"Exercise\"), not an instruction (\"Type here\").",
        "source": "https://www.w3.org/WAI/ARIA/apg/patterns/combobox/"
      },
      {
        "kind": "do",
        "text": "Set `multiple` only when several values really apply; for a single choice leave it off so picking closes the list.",
        "source": "https://www.w3.org/WAI/ARIA/apg/patterns/combobox/"
      }
    ]
  },
  "tab-bar": {
    "use": "Use it for moving between the 3 to 5 top-level sections of a phone app.",
    "avoid": "Do not use it for actions, for views of the same content, or for sections deeper in the app.",
    "instead": [
      {
        "component": "AppNav",
        "when": "you want the right navigation for the platform and width; prefer it over using TabBar directly"
      },
      {
        "component": "Tabs",
        "when": "switching between views inside one screen"
      },
      {
        "component": "NavRail",
        "when": "the window is tablet width or wider"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Pass 3 to 5 `items`; two sections are a segmented control, and more than five hide destinations.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/tab-bars",
        "checkedBy": "tab-count"
      },
      {
        "kind": "dont",
        "text": "Do not put actions (Add, Scan) in `items`; tabs only navigate, and the one main action goes in `center` or the top bar.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/tab-bars"
      },
      {
        "kind": "dont",
        "text": "Do not remove or disable a tab when its section is empty; keep it and explain the empty state in the section.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/tab-bars"
      },
      {
        "kind": "do",
        "text": "Keep the tab bar visible on every screen of a section; hide it only under a modal.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/tab-bars"
      },
      {
        "kind": "do",
        "text": "Give every tab a `label` of one word where possible (\"Home\", \"Classes\"), alongside its icon.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/tab-bars"
      },
      {
        "kind": "do",
        "text": "Set `badge` only for information that needs attention, and set `badgeLabel` so it is read as \"2 items\", not \"2\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/tab-bars"
      }
    ]
  },
  "top-bar": {
    "use": "Use it at the top of a screen to say where the person is, with a way back and the few actions for that screen.",
    "avoid": "Do not use it to move between sections or to hold more than a few controls.",
    "instead": [
      {
        "component": "TabBar",
        "when": "the controls switch between top-level sections"
      },
      {
        "component": "ScreenTitle",
        "when": "the screen needs a heading in the content and no bar actions"
      },
      {
        "component": "Menu",
        "when": "extra actions do not fit; put them behind one More button in `trailing`"
      }
    ],
    "rules": [
      {
        "kind": "do",
        "text": "Keep `title` under 15 characters: a word or short phrase naming this screen.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/toolbars",
        "checkedBy": "use-top-title"
      },
      {
        "kind": "dont",
        "text": "Do not use the app name as `title`; it says nothing about where the person is. Show the Brandmark in `leading` on the home screen.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/toolbars"
      },
      {
        "kind": "do",
        "text": "Put back or the brandmark in `leading` and all actions in `trailing`.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/toolbars",
        "checkedBy": "bar-actions-trailing"
      },
      {
        "kind": "do",
        "text": "Keep `trailing` to the few actions people use most on this screen and move the rest into a More menu.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/toolbars",
        "checkedBy": "crowded-bar"
      },
      {
        "kind": "do",
        "text": "Use plain icon buttons with a `label` in the bar, at most one emphasised action, and place it last.",
        "source": "https://developer.apple.com/design/human-interface-guidelines/toolbars",
        "checkedBy": "bar-filled-action"
      },
      {
        "kind": "do",
        "text": "Use BackButton for going back; do not draw a custom control or label it \"Back\".",
        "source": "https://developer.apple.com/design/human-interface-guidelines/toolbars"
      }
    ]
  }
};
