import { lazyDemo } from "./lazy-demo";
const ShimmerDemo = lazyDemo(() => import("./library/shimmer"), "default");
const ShimmerThumbnail = lazyDemo(() => import("./library/shimmer"), "Thumbnail");
const MessageActionsDemo = lazyDemo(() => import("./library/message-actions"), "default");
const MessageActionsThumbnail = lazyDemo(() => import("./library/message-actions"), "Thumbnail");
const MessageSenderDemo = lazyDemo(() => import("./library/message-sender"), "MessageSenderThumbnailDemo");
const FillInTheBlankDemo = lazyDemo(() => import("./library/fill-in-the-blank"), "default");
const FillInTheBlankThumbnail = lazyDemo(() => import("./library/fill-in-the-blank-thumbnail"), "default");
const RankingFieldDemo = lazyDemo(() => import("./library/ranking-field"), "default");
const RankingFieldThumbnail = lazyDemo(() => import("./library/ranking-field"), "Thumbnail");
const SignatureDemo = lazyDemo(() => import("./library/signature"), "default");
const SignatureThumbnail = lazyDemo(() => import("./library/signature"), "Thumbnail");
const ChoiceMatrixDemo = lazyDemo(() => import("./library/choice-matrix"), "default");
const ChoiceMatrixThumbnail = lazyDemo(() => import("./library/choice-matrix"), "Thumbnail");
const RatingDemo = lazyDemo(() => import("./library/rating"), "default");
const RatingThumbnail = lazyDemo(() => import("./library/rating"), "Thumbnail");
const ChatDemo = lazyDemo(() => import("./library/chat"), "default");
const ChatThumbnail = lazyDemo(() => import("./library/chat"), "Thumbnail");
const MarkdownDemo = lazyDemo(() => import("./library/markdown"), "default");
const QuestionnaireDemo = lazyDemo(() => import("./library/questionnaire"), "default");
const QuestionnaireThumbnail = lazyDemo(() => import("./library/questionnaire"), "Thumbnail");
const ConversationDemo = lazyDemo(() => import("./library/conversation"), "default");
const ConversationThumbnail = lazyDemo(() => import("./library/conversation"), "Thumbnail");
const TodoListDemo = lazyDemo(() => import("./library/todo-list"), "default");
const MessageScrollerDemo = lazyDemo(() => import("./library/message-scroller"), "default");
const MessageScrollerThumbnail = lazyDemo(() => import("./library/message-scroller"), "Thumbnail");
const CitationDemo = lazyDemo(() => import("./library/citation"), "default");
const ActivityDemo = lazyDemo(() => import("./library/activity"), "default");
const ToolDemo = lazyDemo(() => import("./library/tool"), "default");
const ActivityThumbnail = lazyDemo(() => import("./library/ai-work-thumbnails"), "ActivityThumbnail");
const AgentTodoListThumbnail = lazyDemo(() => import("./library/ai-work-thumbnails"), "AgentTodoListThumbnail");
const CitationThumbnail = lazyDemo(() => import("./library/ai-work-thumbnails"), "CitationThumbnail");
const MarkdownThumbnail = lazyDemo(() => import("./library/ai-work-thumbnails"), "MarkdownThumbnail");
const ToolApprovalThumbnail = lazyDemo(() => import("./library/ai-work-thumbnails"), "ToolApprovalThumbnail");
const TextareaDemo = lazyDemo(() => import("./library/textarea"), "default");
const TextareaThumbnail = lazyDemo(() => import("./library/textarea"), "Thumbnail");
const ComposerDemo = lazyDemo(() => import("./library/composer"), "default");
const AttachmentDemo = lazyDemo(() => import("./library/attachment"), "default");
const FileUploadDemo = lazyDemo(() => import("./library/file-upload"), "default");
const FileUploadThumbnail = lazyDemo(() => import("./library/file-upload"), "Thumbnail");
const MarkerDemo = lazyDemo(() => import("./library/marker"), "default");
const MarkerThumbnail = lazyDemo(() => import("./library/marker"), "Thumbnail");
const MessageDemo = lazyDemo(() => import("./library/message"), "default");
const MessageThumbnailDemo = lazyDemo(() => import("./library/message"), "MessageThumbnailDemo");
import type { DemoMap } from "./demo-type";
const AccordionDemo = lazyDemo(() => import("./library/accordion"), "default");
const AlertDialogDemo = lazyDemo(() => import("./library/alert-dialog"), "default");
const AutocompleteDemo = lazyDemo(() => import("./library/autocomplete"), "default");
const AvatarDemo = lazyDemo(() => import("./library/avatar"), "default");
const BadgeDemo = lazyDemo(() => import("./library/badge"), "default");
const BadgeThumbnail = lazyDemo(() => import("./library/badge"), "Thumbnail");
const ButtonGroupDemo = lazyDemo(() => import("./library/button-group"), "default");
const CheckboxDemo = lazyDemo(() => import("./library/checkbox"), "default");
const CheckboxGroupDemo = lazyDemo(() => import("./library/checkbox-group"), "default");
const CollapsibleDemo = lazyDemo(() => import("./library/collapsible"), "default");
const ComboboxDemo = lazyDemo(() => import("./library/combobox"), "default");
const CommandThumbnailDemo = lazyDemo(() => import("./library/command"), "CommandThumbnailDemo");
const ContextMenuDemo = lazyDemo(() => import("./library/context-menu"), "default");
const DialogDemo = lazyDemo(() => import("./library/dialog"), "default");
const DialogThumbnail = lazyDemo(() => import("./library/dialog"), "Thumbnail");
const DrawerDemo = lazyDemo(() => import("./library/drawer"), "default");
const FieldDemo = lazyDemo(() => import("./library/field"), "default");
const FieldThumbnail = lazyDemo(() => import("./library/field"), "Thumbnail");
const FieldsetDemo = lazyDemo(() => import("./library/fieldset"), "default");
const FieldsetThumbnail = lazyDemo(() => import("./library/fieldset"), "Thumbnail");
const FormDemo = lazyDemo(() => import("./library/form"), "default");
const FormThumbnail = lazyDemo(() => import("./library/form"), "Thumbnail");
const InputDemo = lazyDemo(() => import("./library/input"), "default");
const InputGroupPreview = lazyDemo(() => import("./library/input"), "InputGroupPreview");
const InputGroupThumbnail = lazyDemo(() => import("./library/input"), "InputGroupThumbnail");
const DropdownMenuDemo = lazyDemo(() => import("./library/dropdown-menu"), "default");
const MenubarDemo = lazyDemo(() => import("./library/menubar"), "default");
const MeterDemo = lazyDemo(() => import("./library/meter"), "default");
const MeterThumbnail = lazyDemo(() => import("./library/meter"), "Thumbnail");
const NavigationMenuDemo = lazyDemo(() => import("./library/navigation-menu"), "default");
const NavigationMenuThumbnail = lazyDemo(() => import("./library/navigation-menu"), "Thumbnail");
const NumberFieldDemo = lazyDemo(() => import("./library/number-field"), "default");
const OtpFieldDemo = lazyDemo(() => import("./library/otp-field"), "default");
const OtpFieldThumbnail = lazyDemo(() => import("./library/otp-field"), "Thumbnail");
const PopoverDemo = lazyDemo(() => import("./library/popover"), "default");
const PopoverThumbnail = lazyDemo(() => import("./library/popover"), "Thumbnail");
const PreviewCardDemo = lazyDemo(() => import("./library/preview-card"), "default");
const PreviewCardThumbnail = lazyDemo(() => import("./library/preview-card"), "Thumbnail");
const ProgressDemo = lazyDemo(() => import("./library/progress"), "default");
const ProgressThumbnail = lazyDemo(() => import("./library/progress"), "Thumbnail");
const RadioGroupDemo = lazyDemo(() => import("./library/radio-group"), "default");
const ScrollAreaDemo = lazyDemo(() => import("./library/scroll-area"), "default");
const SelectDemo = lazyDemo(() => import("./library/select"), "default");
const SeparatorDemo = lazyDemo(() => import("./library/separator"), "default");
const SharedBackgroundDemo = lazyDemo(() => import("./library/shared-background"), "default");
const SliderDemo = lazyDemo(() => import("./library/slider"), "SliderThumbnail");
const SwitchDemo = lazyDemo(() => import("./library/switch"), "default");
const SwitchThumbnail = lazyDemo(() => import("./library/switch"), "Thumbnail");
const ToastDemo = lazyDemo(() => import("./library/toast"), "default");
const ToggleDemo = lazyDemo(() => import("./library/toggle"), "default");
const ToggleThumbnail = lazyDemo(() => import("./library/toggle"), "Thumbnail");
const ToggleGroupDemo = lazyDemo(() => import("./library/toggle-group"), "default");
const ToggleGroupThumbnail = lazyDemo(() => import("./library/toggle-group"), "Thumbnail");
const ToolbarDemo = lazyDemo(() => import("./library/toolbar"), "default");
const ToolbarThumbnail = lazyDemo(() => import("./library/toolbar"), "Thumbnail");
const TooltipDemo = lazyDemo(() => import("./library/tooltip"), "default");
const TooltipThumbnail = lazyDemo(() => import("./library/tooltip"), "Thumbnail");

// App-owned foundation and conversational demos. The coordinator merges this
// fragment with registry-ui.ts into registry.ts.
export const demosBase: DemoMap = {
  "message-sender": { title: "Message sender", Component: MessageSenderDemo },
  "message-actions": { title: "Message Actions", Component: MessageActionsDemo, Thumbnail: MessageActionsThumbnail },
  "fill-in-the-blank": { title: "FillInTheBlank", Component: FillInTheBlankDemo, Thumbnail: FillInTheBlankThumbnail },
  "ranking-field": { title: "RankingField", Component: RankingFieldDemo, Thumbnail: RankingFieldThumbnail },
  "signature": { title: "Signature", Component: SignatureDemo, Thumbnail: SignatureThumbnail },
  "choice-matrix": { title: "ChoiceMatrix", Component: ChoiceMatrixDemo, Thumbnail: ChoiceMatrixThumbnail },
  "rating": { title: "Rating", Component: RatingDemo, Thumbnail: RatingThumbnail },
  "chat": { title: "Chat", Component: ChatDemo, Thumbnail: ChatThumbnail },
  "markdown": { title: "Markdown", Component: MarkdownDemo, Thumbnail: MarkdownThumbnail },
  "questionnaire": { title: "Questionnaire", Component: QuestionnaireDemo, Thumbnail: QuestionnaireThumbnail },
  "conversation": { title: "Conversation", Component: ConversationDemo, Thumbnail: ConversationThumbnail },
  "todo-list": { title: "Agent todo list", Component: TodoListDemo, Thumbnail: AgentTodoListThumbnail },
  "message-scroller": { title: "Message Scroller", Component: MessageScrollerDemo, Thumbnail: MessageScrollerThumbnail },
  "citation": { title: "Citation", Component: CitationDemo, Thumbnail: CitationThumbnail },
  shimmer: { title: "Shimmer", Component: ShimmerDemo, Thumbnail: ShimmerThumbnail },
  "activity": { title: "Activity", Component: ActivityDemo, Thumbnail: ActivityThumbnail },
  "textarea": { title: "Textarea", Component: TextareaDemo, Thumbnail: TextareaThumbnail },
  "composer": { title: "Composer", Component: ComposerDemo },
  attachment: { title: "Attachment", Component: AttachmentDemo },
  "file-upload": { title: "File Upload", Component: FileUploadDemo, Thumbnail: FileUploadThumbnail },
  marker: { title: "Marker", Component: MarkerDemo, Thumbnail: MarkerThumbnail },
  message: { title: "Message", Component: MessageDemo, Thumbnail: MessageThumbnailDemo },
  accordion: { title: "Accordion", Component: AccordionDemo },
  "alert-dialog": { title: "Alert Dialog", Component: AlertDialogDemo },
  autocomplete: { title: "Autocomplete", Component: AutocompleteDemo },
  avatar: { title: "Avatar", Component: AvatarDemo },
  badge: { title: "Badge", Component: BadgeDemo, Thumbnail: BadgeThumbnail },
  "button-group": { title: "Button Group", Component: ButtonGroupDemo },
  checkbox: { title: "Checkbox", Component: CheckboxDemo },
  "checkbox-group": { title: "Checkbox Group", Component: CheckboxGroupDemo },
  collapsible: { title: "Collapsible", Component: CollapsibleDemo },
  combobox: { title: "Combobox", Component: ComboboxDemo },
  command: { title: "Command", Component: CommandThumbnailDemo },
  "context-menu": { title: "Context Menu", Component: ContextMenuDemo },
  dialog: { title: "Dialog", Component: DialogDemo, Thumbnail: DialogThumbnail },
  drawer: { title: "Drawer", Component: DrawerDemo },
  field: { title: "Field", Component: FieldDemo, Thumbnail: FieldThumbnail },
  fieldset: { title: "Fieldset", Component: FieldsetDemo, Thumbnail: FieldsetThumbnail },
  form: { title: "Form", Component: FormDemo, Thumbnail: FormThumbnail },
  input: { title: "Input", Component: InputDemo },
  "input-group": { title: "Input Group", Component: InputGroupPreview, Thumbnail: InputGroupThumbnail },
  "dropdown-menu": { title: "Dropdown Menu", Component: DropdownMenuDemo },
  menubar: { title: "Menubar", Component: MenubarDemo },
  meter: { title: "Meter", Component: MeterDemo, Thumbnail: MeterThumbnail },
  "navigation-menu": { title: "Navigation Menu", Component: NavigationMenuDemo, Thumbnail: NavigationMenuThumbnail },
  "number-field": { title: "Number Field", Component: NumberFieldDemo },
  "otp-field": { title: "OTP Field", Component: OtpFieldDemo, Thumbnail: OtpFieldThumbnail },
  popover: { title: "Popover", Component: PopoverDemo, Thumbnail: PopoverThumbnail },
  "preview-card": { title: "Preview Card", Component: PreviewCardDemo, Thumbnail: PreviewCardThumbnail },
  progress: { title: "Progress", Component: ProgressDemo, Thumbnail: ProgressThumbnail },
  "radio-group": { title: "Radio Group", Component: RadioGroupDemo },
  "scroll-area": { title: "Scroll Area", Component: ScrollAreaDemo },
  select: { title: "Select", Component: SelectDemo },
  separator: { title: "Separator", Component: SeparatorDemo },
  "shared-background": { title: "Shared background", Component: SharedBackgroundDemo },
  slider: { title: "Slider", Component: SliderDemo },
  switch: { title: "Switch", Component: SwitchDemo, Thumbnail: SwitchThumbnail },
  toast: { title: "Toast", Component: ToastDemo },
  toggle: { title: "Toggle", Component: ToggleDemo, Thumbnail: ToggleThumbnail },
  "toggle-group": { title: "Toggle Group", Component: ToggleGroupDemo, Thumbnail: ToggleGroupThumbnail },
  toolbar: { title: "Toolbar", Component: ToolbarDemo, Thumbnail: ToolbarThumbnail },
  tooltip: { title: "Tooltip", Component: TooltipDemo, Thumbnail: TooltipThumbnail },
  tool: { title: "Tool approval", Component: ToolDemo, Thumbnail: ToolApprovalThumbnail },
};
