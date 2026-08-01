/**
 * DECISIUM — design system.
 *
 * Ponto único de importação: `import { Button, Card } from "@/components/ui"`.
 * Nenhuma tela deve importar de um arquivo interno desta pasta.
 */

export { Button, IconButton } from "./Button";
export type { ButtonProps, ButtonVariant, ButtonSize, IconButtonProps } from "./Button";

export { Badge, StatusPill, ConfidenceIndicator } from "./Status";
export type { BadgeTone, ProcessStatus } from "./Status";

export { Card, CardHeader, Section, EmptyState, Skeleton, SkeletonText } from "./Surface";

export { Field, Input, Textarea, Select } from "./Field";
export type { FieldProps } from "./Field";

export { Dialog, Drawer, Popover, Tooltip, ConfirmDialog } from "./Overlay";
export type {
  DialogProps,
  DialogSize,
  DrawerProps,
  DrawerSide,
  DrawerSize,
  PopoverProps,
  PopoverPlacement,
  TooltipPlacement,
  ConfirmDialogProps,
} from "./Overlay";

export { Tabs, TabsList, TabsPanel, Breadcrumb, Stepper, Accordion } from "./Navigation";
export type {
  TabItem,
  TabsVariant,
  BreadcrumbItem,
  StepItem,
  StepStatus,
  AccordionItem,
} from "./Navigation";

export { Alert, Banner, Progress, Toast, ToastViewport } from "./Feedback";
export type {
  AlertProps,
  AlertTone,
  Criticidade,
  ProgressProps,
  ProgressTone,
  ToastData,
  ToastTone,
} from "./Feedback";

export { DataTable, SelectionSummary, colunaDeSelecao } from "./DataTable";
export type { DataTableProps, TableDensity } from "./DataTable";

export { Timeline } from "./Timeline";
export type { TimelineProps, TimelineEntry, TimelineSource, TimelineTone } from "./Timeline";
