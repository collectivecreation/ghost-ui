import ChoiceGroupCode from "./ui/choice-group.tsx?raw";
import TagGroupCode from "./ui/tag-group.tsx?raw";
import TagItemCode from "./ui/tag-item.tsx?raw";
import TagInputCode from "./ui/tag-input.tsx?raw";
import MessageSenderCode from "./library/message-sender.tsx?raw";
import MessageActionsCode from "./library/message-actions.tsx?raw";
import ChatCode from "./library/chat.tsx?raw";
import MarkdownCode from "./library/markdown.tsx?raw";
import ToolCode from "./library/tool.tsx?raw";
import QuestionnaireCode from "./library/questionnaire.tsx?raw";
import ConversationCode from "./library/conversation.tsx?raw";
import TodoListCode from "./library/todo-list.tsx?raw";
import MessageScrollerCode from "./library/message-scroller.tsx?raw";
import CitationCode from "./library/citation.tsx?raw";
import ActivityCode from "./library/activity.tsx?raw";
import TextareaCode from "./library/textarea.tsx?raw";
import ComposerCode from "./library/composer.tsx?raw";
import AttachmentCode from "./library/attachment.tsx?raw";
import FileUploadCode from "./library/file-upload.tsx?raw";
import MarkerCode from "./library/marker.tsx?raw";
import MessageCode from "./library/message.tsx?raw";
// App-owned map of demo sources as raw text (Vite ?raw).
//
// The Code tab on component pages shows the exact file rendered in
// the Preview tab, so Preview and Code can never drift: same module,
// two views. Keys cover BASE_UI_ORDER in inventory.ts, app-ahead
// `shared-background`. Registry titles/captions stay
// in registry-base.ts / registry-ui.ts.
import AccordionCode from "./library/accordion.tsx?raw";
import AlertDialogCode from "./library/alert-dialog.tsx?raw";
import AutocompleteCode from "./library/autocomplete.tsx?raw";
import AvatarCode from "./library/avatar.tsx?raw";
import ButtonGroupCode from "./library/button-group.tsx?raw";
import CheckboxCode from "./library/checkbox.tsx?raw";
import CheckboxGroupCode from "./library/checkbox-group.tsx?raw";
import CollapsibleCode from "./library/collapsible.tsx?raw";
import ComboboxCode from "./library/combobox.tsx?raw";
import ContextMenuCode from "./library/context-menu.tsx?raw";
import DialogCode from "./library/dialog.tsx?raw";
import DrawerCode from "./library/drawer.tsx?raw";
import FieldCode from "./library/field.tsx?raw";
import FieldsetCode from "./library/fieldset.tsx?raw";
import FormCode from "./library/form.tsx?raw";
import InputCode from "./library/input.tsx?raw";
import DropdownMenuCode from "./library/dropdown-menu.tsx?raw";
import MenubarCode from "./library/menubar.tsx?raw";
import MeterCode from "./library/meter.tsx?raw";
import NavigationMenuCode from "./library/navigation-menu.tsx?raw";
import NumberFieldCode from "./library/number-field.tsx?raw";
import OtpFieldCode from "./library/otp-field.tsx?raw";
import PopoverCode from "./library/popover.tsx?raw";
import PreviewCardCode from "./library/preview-card.tsx?raw";
import ProgressCode from "./library/progress.tsx?raw";
import StepperCode from "./ui/stepper.tsx?raw";
import RadioGroupCode from "./library/radio-group.tsx?raw";
import ScrollAreaCode from "./library/scroll-area.tsx?raw";
import SelectCode from "./library/select.tsx?raw";
import SeparatorCode from "./library/separator.tsx?raw";
import SliderCode from "./library/slider.tsx?raw";
import SwitchCode from "./library/switch.tsx?raw";
import ToastCode from "./library/toast.tsx?raw";
import ToggleCode from "./library/toggle.tsx?raw";
import ToggleGroupCode from "./library/toggle-group.tsx?raw";
import ToolbarCode from "./library/toolbar.tsx?raw";
import TooltipCode from "./library/tooltip.tsx?raw";
import SharedBackgroundCode from "./library/shared-background.tsx?raw";

export const baseCode: Record<string, string> = {
  "chat": ChatCode,
  "markdown": MarkdownCode,
  "tool": ToolCode,
  "questionnaire": QuestionnaireCode,
  "conversation": ConversationCode,
  "todo-list": TodoListCode,
  "message-scroller": MessageScrollerCode,
  "message-sender": MessageSenderCode,
  "message-actions": MessageActionsCode,
  "citation": CitationCode,
  "activity": ActivityCode,
  "textarea": TextareaCode,
  "composer": ComposerCode,
  attachment: AttachmentCode,
  "file-upload": FileUploadCode,
  marker: MarkerCode,
  message: MessageCode,
  accordion: AccordionCode,
  "alert-dialog": AlertDialogCode,
  autocomplete: AutocompleteCode,
  avatar: AvatarCode,
  "button-group": ButtonGroupCode,
  checkbox: CheckboxCode,
  "checkbox-group": CheckboxGroupCode,
  collapsible: CollapsibleCode,
  combobox: ComboboxCode,
  "choice-group": ChoiceGroupCode,
  "tag-group": TagGroupCode,
  "tag-item": TagItemCode,
  "tag-input": TagInputCode,
  "context-menu": ContextMenuCode,
  dialog: DialogCode,
  drawer: DrawerCode,
  field: FieldCode,
  fieldset: FieldsetCode,
  form: FormCode,
  input: InputCode,
  "dropdown-menu": DropdownMenuCode,
  menubar: MenubarCode,
  meter: MeterCode,
  "navigation-menu": NavigationMenuCode,
  "number-field": NumberFieldCode,
  "otp-field": OtpFieldCode,
  popover: PopoverCode,
  "preview-card": PreviewCardCode,
  progress: ProgressCode,
  stepper: StepperCode,
  "radio-group": RadioGroupCode,
  "scroll-area": ScrollAreaCode,
  select: SelectCode,
  separator: SeparatorCode,
  slider: SliderCode,
  switch: SwitchCode,
  toast: ToastCode,
  toggle: ToggleCode,
  "toggle-group": ToggleGroupCode,
  toolbar: ToolbarCode,
  tooltip: TooltipCode,
  "shared-background": SharedBackgroundCode,
};
