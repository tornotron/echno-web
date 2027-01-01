'use client';

import { useState } from 'react';
import { toast } from '@/lib/styles/toast-styles';
import { Button } from '@/components/shadcn/button';
import { useCan } from '@/hooks/use-can';
import {
  VENDOR_CREATE_ACCESS,
  VENDOR_DELETE_ACCESS,
  VENDOR_EDIT_ACCESS,
} from '@/nav/access/roles';
import { Badge } from '@/components/shadcn/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card';
import { Input } from '@/components/shadcn/input';
import { Label } from '@/components/shadcn/label';
import { Switch } from '@/components/shadcn/switch';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/shadcn/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/shadcn/alert-dialog';
import { Edit, Mail, Phone, Plus, Star, Trash2 } from 'lucide-react';
import {
  Empty,
  EmptyMedia,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from '@/components/shadcn/empty';
import { PhoneDisplay, PhoneInput } from '@/components/shadcn/phone-input';
import { getErrorMessage, getErrorTitle } from '@tornotron/echno-core';
import {
  useAddVendorContact,
  useDeleteVendorContact,
  useUpdateVendorContact,
  useVendorContacts,
} from '@tornotron/echno-core/vendor/hooks';
import type {
  CreateVendorContactRequest,
  VendorContact,
} from '@tornotron/echno-core/vendor/types';

interface VendorContactsTabProps {
  vendorId: number;
}

export function VendorContactsTab({ vendorId }: VendorContactsTabProps) {
  // Adding, changing and removing a vendor's records ask the vendor's own
  // create, edit and delete permissions on the access matrix.
  const { allowed: canCreate } = useCan(VENDOR_CREATE_ACCESS);
  const { allowed: canEdit } = useCan(VENDOR_EDIT_ACCESS);
  const { allowed: canDelete } = useCan(VENDOR_DELETE_ACCESS);
  const { data: contacts = [] } = useVendorContacts(vendorId);
  const addContact = useAddVendorContact(vendorId);
  const updateContact = useUpdateVendorContact(vendorId);
  const removeContact = useDeleteVendorContact(vendorId);

  const [dialog, setDialog] = useState<{
    open: boolean;
    editing?: VendorContact;
  }>({ open: false });
  const [form, setForm] = useState<CreateVendorContactRequest>({});
  const [toDelete, setToDelete] = useState<VendorContact | null>(null);

  function openAdd() {
    setForm({});
    setDialog({ open: true });
  }

  function openEdit(c: VendorContact) {
    setForm({
      contactPerson: c.contactPerson,
      email: c.email,
      phone: c.phone,
      alternatePhone: c.alternatePhone,
      primary: c.primary,
    });
    setDialog({ open: true, editing: c });
  }

  function submit() {
    if (addContact.isPending || updateContact.isPending) return;
    if (!form.contactPerson?.trim() && !form.email?.trim()) {
      toast.error('At least a contact person or email is required.');
      return;
    }
    const onSuccess = () => {
      toast.success(dialog.editing ? 'Contact updated.' : 'Contact added.');
      setDialog({ open: false });
    };
    if (dialog.editing) {
      updateContact.mutate(
        { contactId: dialog.editing.id, contactInput: form },
        {
          onSuccess,
          onError: (error) => {
            toast.error(getErrorTitle(error, 'Failed to Update Contact'), {
              description: getErrorMessage(error),
            });
          },
        }
      );
    } else {
      addContact.mutate(form, {
        onSuccess,
        onError: (error) => {
          toast.error(getErrorTitle(error, 'Failed to Add Contact'), {
            description: getErrorMessage(error),
          });
        },
      });
    }
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" /> Contacts
          </CardTitle>
          {canCreate && (
            <Button size="sm" onClick={openAdd}>
              <Plus className="mr-2 h-4 w-4" /> Add Contact
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {contacts.length === 0 ? (
            <Empty variant="inline">
              <EmptyMedia variant="icon">
                <Phone className="size-6" />
              </EmptyMedia>
              <EmptyHeader>
                <EmptyTitle>No contacts yet</EmptyTitle>
                <EmptyDescription>
                  Add a contact person for this vendor.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="space-y-3">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="flex items-start justify-between rounded-lg border border-zinc-200 p-4 dark:border-zinc-700"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">
                        {c.contactPerson ?? 'Unnamed'}
                      </p>
                      {c.primary && (
                        <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                          <Star className="mr-1 h-3 w-3" /> Primary
                        </Badge>
                      )}
                    </div>
                    {c.email && (
                      <p className="flex items-center gap-1 text-sm text-zinc-500">
                        <Mail className="h-3 w-3" />
                        {c.email}
                      </p>
                    )}
                    {(c.phone || c.alternatePhone) && (
                      <div className="flex flex-col gap-0.5">
                        {c.phone && (
                          <PhoneDisplay
                            value={c.phone}
                            asLink
                            numberClassName="text-zinc-500"
                          />
                        )}
                        {c.alternatePhone && (
                          <PhoneDisplay
                            value={c.alternatePhone}
                            asLink
                            numberClassName="text-zinc-500"
                          />
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {canEdit && (
                      <Button
                        aria-label="Edit"
                        size="sm"
                        variant="ghost"
                        onClick={() => openEdit(c)}
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        aria-label="Delete"
                        size="sm"
                        variant="ghost"
                        className="text-red-500 hover:text-red-600"
                        onClick={() => setToDelete(c)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={dialog.open} onOpenChange={(o) => setDialog({ open: o })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog.editing ? 'Edit Contact' : 'Add Contact'}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Contact Person</Label>
              <Input
                aria-label="Contact Person"
                value={form.contactPerson ?? ''}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    contactPerson: e.target.value || undefined,
                  }))
                }
                placeholder="Rajesh Kumar"
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                aria-label="Email"
                type="email"
                value={form.email ?? ''}
                onChange={(e) =>
                  setForm((p) => ({ ...p, email: e.target.value || undefined }))
                }
                placeholder="rajesh@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <PhoneInput
                value={form.phone ?? ''}
                onChange={(value) =>
                  setForm((p) => ({ ...p, phone: value || undefined }))
                }
              />
            </div>
            <div className="col-span-2">
              <Label>Alternate Phone</Label>
              <PhoneInput
                value={form.alternatePhone ?? ''}
                onChange={(value) =>
                  setForm((p) => ({
                    ...p,
                    alternatePhone: value || undefined,
                  }))
                }
              />
            </div>
            <div className="col-span-2 flex items-center justify-between rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
              <div>
                <p className="text-sm font-medium">Primary Contact</p>
                <p className="text-xs text-zinc-500">
                  Mark as the main point of contact
                </p>
              </div>
              <Switch
                checked={form.primary ?? false}
                onCheckedChange={(v) => setForm((p) => ({ ...p, primary: v }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialog({ open: false })}
            >
              Cancel
            </Button>
            <Button
              onClick={submit}
              disabled={addContact.isPending || updateContact.isPending}
            >
              {addContact.isPending || updateContact.isPending
                ? 'Saving...'
                : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete contact?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove {toDelete?.contactPerson ?? 'this contact'} from the
              vendor.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (!toDelete) return;
                removeContact.mutate(toDelete.id, {
                  onSuccess: () => {
                    toast.success('Contact removed.');
                    setToDelete(null);
                  },
                  onError: (error) => {
                    toast.error(
                      getErrorTitle(error, 'Failed to Delete Contact'),
                      {
                        description: getErrorMessage(error),
                      }
                    );
                  },
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
