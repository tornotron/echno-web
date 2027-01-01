'use client';

import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { routes } from '@/nav';
import { useInvoiceById, useUpdateInvoice } from '@/hooks/invoices';
import { getErrorTitle, getErrorMessage } from '@tornotron/echno-core';
import { Button } from '@/components/shadcn/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { Textarea } from '@/components/shadcn/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/shadcn/table';
import { useProjects } from '@tornotron/echno-core/project/hooks';
import { useCostCategories } from '@tornotron/echno-core/finance/hooks';
import {
  ConstructionInvoice,
  ConstructionInvoiceType,
  ConstructionInvoiceStatus,
  InvoiceLineDraft,
  InvoiceFormData,
  invoiceTypeLabels,
  invoiceStatusLabels,
} from '@/types/finance/invoice';
import {
  Save,
  X,
  FileText,
  Plus,
  Trash2,
  Hash,
  Calendar,
  Loader2,
} from 'lucide-react';
import {
  Empty,
  EmptyErrorMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { PageHeader, AccessGate } from '@/components/common';
import Link from 'next/link';
import { format } from 'date-fns';
import { toast } from '@/lib/styles/toast-styles';
import { FINANCE_EDIT_ACCESS } from '@/nav/access/roles';

interface EditInvoicePageProps {
  params: Promise<{ id: string }>;
}

function EditInvoicePageContent({ params }: EditInvoicePageProps) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const { data: invoice, isLoading, isError } = useInvoiceById(id);

  if (isLoading)
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
      </div>
    );
  if (isError)
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <FileText className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Failed to load invoice</EmptyTitle>
          <EmptyDescription>
            An unexpected error occurred. Please try again.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.invoices.href}>Back to Invoices</Link>
        </Button>
      </Empty>
    );
  if (!invoice)
    return (
      <Empty variant="default">
        <EmptyErrorMedia>
          <FileText className="size-6" />
        </EmptyErrorMedia>
        <EmptyHeader>
          <EmptyTitle>Invoice not found</EmptyTitle>
          <EmptyDescription>
            This record may have been deleted or does not exist.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href={routes.finance.invoices.href}>Back to Invoices</Link>
        </Button>
      </Empty>
    );

  return <InvoiceEditForm initialData={invoice} invoiceId={id} />;
}

interface InvoiceEditFormProps {
  initialData: ConstructionInvoice;
  invoiceId: string;
}

const NO_COST_CATEGORY = 'none';

function InvoiceEditForm({ initialData, invoiceId }: InvoiceEditFormProps) {
  const router = useRouter();
  const { data: projects = [] } = useProjects();
  const { data: costCategories = [] } = useCostCategories(true);
  const { mutate: updateInvoice, isPending } = useUpdateInvoice();
  const [lineItems, setLineItems] = useState<InvoiceLineDraft[]>(() =>
    initialData.lines.map((line) => ({
      id: line.id,
      description: line.description ?? '',
      quantity: line.quantity,
      unit: line.unit,
      unitPrice: line.unitPrice,
      taxRate: line.taxRate,
      taxAmount: line.taxAmount,
      subtotal: line.subtotal,
      total: line.total,
      costCategoryId: line.costCategoryId ?? null,
    }))
  );
  const [formData, setFormData] = useState<InvoiceFormData>(() => ({
    invoiceNumber: initialData.invoiceNumber,
    type: initialData.type,
    status: initialData.status,
    projectId: initialData.projectId ?? projects[0]?.id ?? 1,
    issueDate: initialData.issueDate ?? '',
    dueDate: initialData.dueDate ?? '',
    subtotal: initialData.subtotal,
    taxAmount: initialData.taxAmount,
    discountAmount: initialData.discountAmount,
    totalAmount: initialData.totalAmount,
    paidAmount: initialData.paidAmount,
    balanceAmount: initialData.balanceAmount,
    paymentTerms: initialData.paymentTerms ?? 'Net 30',
    paymentMethod: initialData.paymentMethod ?? '',
    gstNumber: initialData.gstNumber ?? '',
    taxType: initialData.taxType ?? 'GST',
    notes: initialData.notes ?? '',
  }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Update is a full replacement: lifecycle status is editable here, while
    // paymentStatus and the settled paymentDate stay backend-owned and are
    // carried over from the loaded invoice. Money totals are recomputed
    // server-side from the lines.
    updateInvoice(
      {
        id: invoiceId,
        req: {
          type: formData.type,
          status: formData.status,
          paymentStatus: initialData.paymentStatus,
          projectId: formData.projectId,
          issueDate: format(new Date(formData.issueDate), 'yyyy-MM-dd'),
          dueDate: format(new Date(formData.dueDate), 'yyyy-MM-dd'),
          paymentDate: initialData.paymentDate,
          paymentTerms: formData.paymentTerms.trim() || undefined,
          paymentMethod: formData.paymentMethod.trim() || undefined,
          gstNumber: formData.gstNumber.trim() || undefined,
          taxType: formData.taxType.trim() || undefined,
          notes: formData.notes.trim() || undefined,
          lines: lineItems.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: item.unitPrice,
            taxRate: item.taxRate,
            costCategoryId: item.costCategoryId ?? null,
          })),
        },
      },
      {
        onSuccess: () => {
          toast.success('Invoice updated successfully');
          router.push(routes.finance.invoices.detail(invoiceId).href);
        },
        onError: (err) => {
          toast.error(getErrorTitle(err, 'Failed to update invoice'), {
            description: getErrorMessage(err),
          });
        },
      }
    );
  };

  const handleInputChange = (
    field: keyof InvoiceFormData,
    value: string | number
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleLineItemChange = (
    index: number,
    field: keyof InvoiceLineDraft,
    value: string | number
  ) => {
    const newItems = [...lineItems];
    const item = newItems[index];

    if (field === 'quantity' || field === 'unitPrice' || field === 'taxRate') {
      const qty = field === 'quantity' ? Number(value) : item.quantity;
      const price = field === 'unitPrice' ? Number(value) : item.unitPrice;
      const tax = field === 'taxRate' ? Number(value) : item.taxRate;

      item.subtotal = qty * price;
      item.taxAmount = (item.subtotal * tax) / 100;
      item.total = item.subtotal + item.taxAmount;
    }

    (item as InvoiceLineDraft)[field] = value as never;
    newItems[index] = item;
    setLineItems(newItems);

    const subtotal = newItems.reduce((sum, i) => sum + i.subtotal, 0);
    const taxAmount = newItems.reduce((sum, i) => sum + i.taxAmount, 0);
    const totalAmount = subtotal + taxAmount - (formData.discountAmount || 0);

    setFormData((prev) => ({
      ...prev,
      subtotal,
      taxAmount,
      totalAmount,
      balanceAmount: totalAmount - (prev.paidAmount || 0),
    }));
  };

  const handleLineCategoryChange = (index: number, value: string) => {
    const newItems = [...lineItems];
    newItems[index] = {
      ...newItems[index],
      costCategoryId: value === NO_COST_CATEGORY ? null : value,
    };
    setLineItems(newItems);
  };

  const addLineItem = () => {
    const newItem: InvoiceLineDraft = {
      id: crypto.randomUUID(),
      description: '',
      quantity: 1,
      unit: 'LS',
      unitPrice: 0,
      taxRate: 18,
      taxAmount: 0,
      subtotal: 0,
      total: 0,
      costCategoryId: null,
    };
    setLineItems([...lineItems, newItem]);
  };

  const removeLineItem = (index: number) => {
    if (lineItems.length > 1) {
      const newItems = lineItems.filter((_, i) => i !== index);
      setLineItems(newItems);

      const subtotal = newItems.reduce((sum, i) => sum + i.subtotal, 0);
      const taxAmount = newItems.reduce((sum, i) => sum + i.taxAmount, 0);
      const totalAmount = subtotal + taxAmount - (formData.discountAmount || 0);

      setFormData((prev) => ({
        ...prev,
        subtotal,
        taxAmount,
        totalAmount,
        balanceAmount: totalAmount - (prev.paidAmount || 0),
      }));
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Edit Invoice"
        description="Update invoice information and line items"
      />

      <div className="max-w-5xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Invoice Information Card */}
          <Card>
            <CardContent>
              <div className="mb-6">
                <CardTitle>Invoice Information</CardTitle>
                <CardDescription>
                  Basic details about the invoice
                </CardDescription>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Invoice Number */}
                <div className="space-y-2">
                  <Label htmlFor="invoiceNumber">Invoice Number</Label>
                  <Input
                    id="invoiceNumber"
                    value={formData.invoiceNumber}
                    disabled
                    className="bg-muted"
                  />
                </div>

                {/* Type */}
                <div className="space-y-2">
                  <Label htmlFor="type">
                    Type <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) =>
                      handleInputChange(
                        'type',
                        value as ConstructionInvoiceType
                      )
                    }
                  >
                    <SelectTrigger id="type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(invoiceTypeLabels).map(
                        ([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Status */}
                <div className="space-y-2">
                  <Label htmlFor="status">
                    Status <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) =>
                      handleInputChange(
                        'status',
                        value as ConstructionInvoiceStatus
                      )
                    }
                  >
                    <SelectTrigger id="status" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(invoiceStatusLabels).map(
                        ([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Project */}
                <div className="space-y-2">
                  <Label htmlFor="projectId">
                    Project <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={formData.projectId?.toString()}
                    onValueChange={(value) =>
                      handleInputChange('projectId', Number(value))
                    }
                  >
                    <SelectTrigger id="projectId" className="w-full">
                      <SelectValue placeholder="Select project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((project) => (
                        <SelectItem
                          key={project.id}
                          value={project.id.toString()}
                        >
                          {project.projectName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Issue Date */}
                <div className="space-y-2">
                  <Label htmlFor="issueDate">
                    Issue Date <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Calendar className="text-muted-foreground pointer-events-none absolute top-3 left-3 h-4 w-4" />
                    <Input
                      id="issueDate"
                      type="date"
                      value={format(
                        new Date(formData.issueDate || ''),
                        'yyyy-MM-dd'
                      )}
                      onChange={(e) =>
                        handleInputChange('issueDate', e.target.value)
                      }
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                {/* Due Date */}
                <div className="space-y-2">
                  <Label htmlFor="dueDate">
                    Due Date <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Calendar className="text-muted-foreground pointer-events-none absolute top-3 left-3 h-4 w-4" />
                    <Input
                      id="dueDate"
                      type="date"
                      value={format(
                        new Date(formData.dueDate || ''),
                        'yyyy-MM-dd'
                      )}
                      onChange={(e) =>
                        handleInputChange('dueDate', e.target.value)
                      }
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                {/* Payment Terms */}
                <div className="space-y-2">
                  <Label htmlFor="paymentTerms">Payment Terms</Label>
                  <Input
                    id="paymentTerms"
                    value={formData.paymentTerms}
                    onChange={(e) =>
                      handleInputChange('paymentTerms', e.target.value)
                    }
                    placeholder="e.g., Net 30"
                  />
                </div>

                {/* GST Number */}
                <div className="space-y-2">
                  <Label htmlFor="gstNumber">GST/Tax Number</Label>
                  <div className="relative">
                    <Hash className="text-muted-foreground pointer-events-none absolute top-3 left-3 h-4 w-4" />
                    <Input
                      id="gstNumber"
                      value={formData.gstNumber}
                      onChange={(e) =>
                        handleInputChange('gstNumber', e.target.value)
                      }
                      placeholder="Enter GST number"
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* Payment Method */}
                <div className="space-y-2">
                  <Label htmlFor="paymentMethod">Payment Method</Label>
                  <Input
                    id="paymentMethod"
                    value={formData.paymentMethod}
                    onChange={(e) =>
                      handleInputChange('paymentMethod', e.target.value)
                    }
                    placeholder="e.g., Bank Transfer"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Line Items Card */}
          <Card>
            <CardContent>
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <CardTitle>Line Items</CardTitle>
                  <CardDescription>
                    Update products or services in this invoice
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  onClick={addLineItem}
                  variant="outline"
                  size="sm"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Item
                </Button>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      <TableHead className="min-w-[250px]">
                        Description *
                      </TableHead>
                      <TableHead className="min-w-[180px]">
                        Cost Category
                      </TableHead>
                      <TableHead className="min-w-[100px]">
                        Quantity *
                      </TableHead>
                      <TableHead className="min-w-[100px]">Unit</TableHead>
                      <TableHead className="min-w-[120px]">
                        Unit Price (₹) *
                      </TableHead>
                      <TableHead className="min-w-[100px]">
                        Tax Rate (%)
                      </TableHead>
                      <TableHead className="min-w-[120px]">
                        Subtotal (₹)
                      </TableHead>
                      <TableHead className="min-w-[120px]">
                        Tax Amount (₹)
                      </TableHead>
                      <TableHead className="min-w-[120px]">Total (₹)</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lineItems.map((item, index) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">
                          {index + 1}
                        </TableCell>
                        <TableCell>
                          <Textarea
                            aria-label={`Description, row ${index + 1}`}
                            value={item.description}
                            onChange={(e) =>
                              handleLineItemChange(
                                index,
                                'description',
                                e.target.value
                              )
                            }
                            placeholder="Enter item description"
                            rows={2}
                            required
                            className="min-h-[60px] text-xs"
                          />
                        </TableCell>
                        <TableCell>
                          <Select
                            value={item.costCategoryId ?? NO_COST_CATEGORY}
                            onValueChange={(value) =>
                              handleLineCategoryChange(index, value)
                            }
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue placeholder="Untagged" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={NO_COST_CATEGORY}>
                                Untagged
                              </SelectItem>
                              {costCategories.map((category) => (
                                <SelectItem
                                  key={category.id}
                                  value={category.id}
                                >
                                  {category.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            aria-label={`Quantity, row ${index + 1}`}
                            type="number"
                            value={item.quantity}
                            onChange={(e) =>
                              handleLineItemChange(
                                index,
                                'quantity',
                                Number.parseFloat(e.target.value) || 0
                              )
                            }
                            placeholder="1"
                            min="0"
                            step="0.01"
                            required
                            className="h-9"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            aria-label={`Unit, row ${index + 1}`}
                            value={item.unit}
                            onChange={(e) =>
                              handleLineItemChange(
                                index,
                                'unit',
                                e.target.value
                              )
                            }
                            placeholder="LS"
                            className="h-9"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            aria-label={`Unit price, row ${index + 1}`}
                            type="number"
                            prefix="₹"
                            value={item.unitPrice}
                            onChange={(e) =>
                              handleLineItemChange(
                                index,
                                'unitPrice',
                                Number.parseFloat(e.target.value) || 0
                              )
                            }
                            placeholder="0.00"
                            min="0"
                            step="0.01"
                            required
                            className="h-9"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            aria-label={`Tax rate, row ${index + 1}`}
                            type="number"
                            suffix="%"
                            value={item.taxRate}
                            onChange={(e) =>
                              handleLineItemChange(
                                index,
                                'taxRate',
                                Number.parseFloat(e.target.value) || 0
                              )
                            }
                            placeholder="18"
                            min="0"
                            step="0.01"
                            className="h-9"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            aria-label="Subtotal"
                            type="number"
                            prefix="₹"
                            value={item.subtotal.toFixed(2)}
                            disabled
                            className="h-9"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            aria-label="Tax amount"
                            type="number"
                            prefix="₹"
                            value={item.taxAmount.toFixed(2)}
                            disabled
                            className="h-9"
                          />
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold whitespace-nowrap text-zinc-900 dark:text-zinc-100">
                            ₹{item.total.toFixed(2)}
                          </div>
                        </TableCell>
                        <TableCell>
                          {lineItems.length > 1 && (
                            <Button
                              aria-label="Remove item"
                              type="button"
                              onClick={() => removeLineItem(index)}
                              variant="ghost"
                              size="sm"
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Summary */}
              <div className="mt-6 space-y-3 rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800/50">
                <div className="flex justify-between text-sm">
                  <span>Subtotal:</span>
                  <span className="font-medium">
                    ₹{(formData.subtotal || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Tax:</span>
                  <span className="font-medium">
                    ₹{(formData.taxAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="border-t border-zinc-200 pt-3 dark:border-zinc-700">
                  <div className="flex justify-between font-semibold">
                    <span>Total:</span>
                    <span className="text-lg text-blue-600 dark:text-blue-400">
                      ₹{(formData.totalAmount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Additional Information Card */}
          <Card>
            <CardContent>
              <div className="mb-6">
                <CardTitle>Additional Information</CardTitle>
                <CardDescription>Notes and terms</CardDescription>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    placeholder="Add any notes or special instructions"
                    rows={4}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex gap-4">
            <Button type="submit" disabled={isPending}>
              <Save className="mr-2 h-4 w-4" />
              {isPending ? 'Updating...' : 'Update Invoice'}
            </Button>
            <Button variant="outline" asChild>
              <Link href={routes.finance.invoices.detail(invoiceId).href}>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Link>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EditInvoicePage(
  props: Parameters<typeof EditInvoicePageContent>[0]
) {
  return (
    <AccessGate
      config={FINANCE_EDIT_ACCESS}
      subject="edit construction invoices"
      allowed="roles your organization has given this permission"
      backHref={routes.finance.href}
      backLabel="Back to Finance"
    >
      <EditInvoicePageContent {...props} />
    </AccessGate>
  );
}
