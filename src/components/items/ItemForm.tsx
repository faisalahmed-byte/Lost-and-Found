import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Crosshair,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { validateImageFile } from '@/lib/privacy';
import { ITEM_CATEGORIES, type ItemCategory, type ItemReport, type ItemType, type NewItemInput } from '@/types';

interface ItemFormProps {
  itemType: ItemType;
  initialItem?: ItemReport;
  submitLabel?: string;
  onSuccess?: (result: { item: ItemReport; matchesCount: number }) => void;
  onCancel?: () => void;
}

export function ItemForm({
  itemType,
  initialItem,
  submitLabel,
  onSuccess,
  onCancel,
}: ItemFormProps) {
  const { createReport, updateReport, uploadItemImage } = useApp();
  const { toast } = useToast();

  const [title, setTitle] = useState(initialItem?.title ?? '');
  const [category, setCategory] = useState<ItemCategory>(
    initialItem?.category ?? 'Electronics'
  );
  const [description, setDescription] = useState(initialItem?.description ?? '');
  const [imageUrl, setImageUrl] = useState<string | null>(initialItem?.image_url ?? null);
  const [color, setColor] = useState(initialItem?.color ?? '');
  const [brand, setBrand] = useState(initialItem?.brand ?? '');
  const [itemDate, setItemDate] = useState(
    initialItem?.item_date ?? new Date().toISOString().split('T')[0]
  );
  const [location, setLocation] = useState(initialItem?.location ?? '');
  const [latitude, setLatitude] = useState(
    initialItem?.latitude !== null && initialItem?.latitude !== undefined
      ? String(initialItem.latitude)
      : ''
  );
  const [longitude, setLongitude] = useState(
    initialItem?.longitude !== null && initialItem?.longitude !== undefined
      ? String(initialItem.longitude)
      : ''
  );
  const [distinguishingFeatures, setDistinguishingFeatures] = useState(
    initialItem?.distinguishing_features ?? ''
  );
  const [custodyLocation, setCustodyLocation] = useState(
    initialItem?.custody_location ?? ''
  );
  const [contactPreference, setContactPreference] = useState<
    'in_app' | 'email_after_verify' | 'security_desk'
  >(
    (initialItem?.contact_preference as 'in_app' | 'email_after_verify' | 'security_desk') ??
      'in_app'
  );

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (title.trim().length < 2) next.title = 'Please enter a descriptive item name (min 2 chars).';
    if (description.trim().length < 10)
      next.description = 'Please provide at least 10 characters describing the item.';
    if (!itemDate) next.itemDate = 'Please select the date.';
    if (location.trim().length < 2) next.location = 'Please specify the location.';
    if (itemType === 'found' && custodyLocation.trim().length < 2) {
      next.custodyLocation = 'Please specify where the found item is currently kept.';
    }
    if (latitude && Number.isNaN(Number(latitude))) next.latitude = 'Invalid latitude.';
    if (longitude && Number.isNaN(Number(longitude))) next.longitude = 'Invalid longitude.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const check = validateImageFile(file);
    if (!check.valid) {
      toast({ title: 'Invalid Image', description: check.error, variant: 'error' });
      return;
    }

    setUploading(true);
    const { url, error } = await uploadItemImage(file);
    setUploading(false);

    if (error || !url) {
      toast({
        title: 'Image Upload Failed',
        description: error ?? 'Could not process image.',
        variant: 'error',
      });
      return;
    }
    setImageUrl(url);
    toast({ title: 'Image Ready', description: 'Photo attached to your report.', variant: 'success' });
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: 'Geolocation Unsupported',
        description: 'Your browser does not support GPS coordinates.',
        variant: 'warning',
      });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(5));
        setLongitude(pos.coords.longitude.toFixed(5));
        setLocating(false);
        toast({
          title: 'Coordinates Captured',
          description: 'GPS coordinates added for precision AI proximity matching.',
          variant: 'success',
        });
      },
      () => {
        setLocating(false);
        toast({
          title: 'Location Permission Denied',
          description: 'You can still enter the location name manually.',
          variant: 'info',
        });
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: NewItemInput = {
      item_type: itemType,
      title: title.trim(),
      category,
      description: description.trim(),
      image_url: imageUrl,
      color: color.trim(),
      brand: brand.trim(),
      item_date: itemDate,
      location: location.trim(),
      latitude: latitude.trim() ? Number(latitude) : null,
      longitude: longitude.trim() ? Number(longitude) : null,
      distinguishing_features: distinguishingFeatures.trim(),
      custody_location: itemType === 'found' ? custodyLocation.trim() : null,
      contact_preference: contactPreference,
    };

    setSubmitting(true);
    if (initialItem) {
      const res = await updateReport(initialItem.id, payload);
      setSubmitting(false);
      if (res.error || !res.item) {
        toast({ title: 'Update Failed', description: res.error, variant: 'error' });
        return;
      }
      toast({
        title: 'Report Updated & Matches Recalculated',
        description:
          res.matchesCreated > 0
            ? `Found ${res.matchesCreated} new potential AI match(es)!`
            : 'All active match scores have been refreshed.',
        variant: 'success',
      });
      onSuccess?.({ item: res.item, matchesCount: res.matchesCreated });
    } else {
      const res = await createReport(payload);
      setSubmitting(false);
      if (res.error || !res.item) {
        toast({ title: 'Submission Failed', description: res.error, variant: 'error' });
        return;
      }
      toast({
        title: `${itemType === 'lost' ? 'Lost' : 'Found'} Report Published`,
        description:
          res.matchesCreated.length > 0
            ? `AI Matching Engine found ${res.matchesCreated.length} potential match(es)!`
            : 'Saved! You will be notified automatically when a matching report appears.',
        variant: 'success',
      });
      onSuccess?.({ item: res.item, matchesCount: res.matchesCreated.length });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <Card>
        <CardContent className="pt-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <Label htmlFor="item-title">Item Name *</Label>
              <Input
                id="item-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  itemType === 'lost'
                    ? 'e.g., Apple AirPods Pro in Brown Case'
                    : 'e.g., Black Leather Wallet found near Library'
                }
              />
              {errors.title && <p className="text-xs text-rose-600">{errors.title}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="item-category">Category *</Label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-description">Detailed Description *</Label>
            <Textarea
              id="item-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe appearance, model, accessories, and context. Avoid posting full serial numbers, ID numbers, or phone numbers publicly."
              rows={4}
            />
            {errors.description && <p className="text-xs text-rose-600">{errors.description}</p>}
          </div>

          {/* Image Upload */}
          <div className="space-y-2">
            <Label>Item Photo (JPEG, PNG, WebP, GIF — max 5 MB)</Label>
            {imageUrl ? (
              <div className="relative flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <img
                  src={imageUrl}
                  alt="Uploaded preview"
                  className="h-28 w-36 rounded-lg object-cover border border-slate-200 bg-white"
                />
                <div className="flex-1 text-center sm:text-left">
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Image attached
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Visual preview will appear on browse cards and AI match comparisons.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setImageUrl(null)}
                  className="text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </Button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-6 py-8 text-center hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors">
                {uploading ? (
                  <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Camera className="h-6 w-6" />
                  </div>
                )}
                <span className="mt-3 text-sm font-semibold text-slate-700">
                  {uploading ? 'Uploading image...' : 'Click to upload an image'}
                </span>
                <span className="mt-1 text-xs text-slate-400 inline-flex items-center gap-1">
                  <Upload className="h-3 w-3" />
                  PNG, JPG, WebP up to 5 MB
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="item-color">Primary Color</Label>
              <Input
                id="item-color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g., Black, Navy Blue"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="item-brand">Brand / Make</Label>
              <Input
                id="item-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., Apple, Bellroy, Nike"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="item-date">
                {itemType === 'lost' ? 'Lost Date *' : 'Found Date *'}
              </Label>
              <Input
                id="item-date"
                type="date"
                value={itemDate}
                onChange={(e) => setItemDate(e.target.value)}
              />
              {errors.itemDate && <p className="text-xs text-rose-600">{errors.itemDate}</p>}
            </div>
          </div>

          {/* Location & Optional Coordinates */}
          <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="item-location">
                {itemType === 'lost' ? 'Lost Location *' : 'Found Location *'}
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDetectLocation}
                disabled={locating}
              >
                {locating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Crosshair className="h-3.5 w-3.5 text-indigo-600" />
                )}
                Use GPS Coordinates
              </Button>
            </div>
            <Input
              id="item-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Central Science Library, 2nd Floor West Wing"
            />
            {errors.location && <p className="text-xs text-rose-600">{errors.location}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <Label htmlFor="item-lat" className="text-xs text-slate-500">
                  Latitude (optional)
                </Label>
                <Input
                  id="item-lat"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="e.g., 37.4275"
                />
                {errors.latitude && <p className="text-xs text-rose-600">{errors.latitude}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="item-lng" className="text-xs text-slate-500">
                  Longitude (optional)
                </Label>
                <Input
                  id="item-lng"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="e.g., -122.1697"
                />
                {errors.longitude && <p className="text-xs text-rose-600">{errors.longitude}</p>}
              </div>
            </div>
          </div>

          {/* Privacy-protected Distinguishing Features */}
          <div className="space-y-1.5 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              <Label htmlFor="item-features" className="text-indigo-950 font-semibold">
                Distinguishing Features (Private Verification Clue)
              </Label>
            </div>
            <p className="text-xs text-indigo-800/80">
              Hidden from public listings. Used to verify true ownership before handoff (e.g.,
              engraved initials, lockscreen photo, hidden contents, unique sticker).
            </p>
            <Textarea
              id="item-features"
              value={distinguishingFeatures}
              onChange={(e) => setDistinguishingFeatures(e.target.value)}
              placeholder="Enter secret or specific identifying marks..."
              rows={2}
              className="bg-white"
            />
          </div>

          {itemType === 'found' ? (
            <div className="space-y-1.5">
              <Label htmlFor="custody-location">Current Custody Location *</Label>
              <Input
                id="custody-location"
                value={custodyLocation}
                onChange={(e) => setCustodyLocation(e.target.value)}
                placeholder="e.g., Student Union Lost & Found Desk, or With Finder"
              />
              {errors.custodyLocation && (
                <p className="text-xs text-rose-600">{errors.custodyLocation}</p>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="contact-pref">Contact Preference</Label>
              <select
                id="contact-pref"
                value={contactPreference}
                onChange={(e) =>
                  setContactPreference(
                    e.target.value as 'in_app' | 'email_after_verify' | 'security_desk'
                  )
                }
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="in_app">In-app Secure Verification Only (Recommended)</option>
                <option value="email_after_verify">Reveal Contact Only After Verification</option>
                <option value="security_desk">Coordinate Through Campus / Venue Security Desk</option>
              </select>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="lg" disabled={submitting || uploading}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Running AI Matching...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {submitLabel ??
                (itemType === 'lost' ? 'Submit Lost Report & Find Matches' : 'Submit Found Report & Notify Matches')}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
