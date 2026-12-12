import React, { useState } from 'react';
import {
  Camera,
  CheckCircle,
  Crosshair,
  MagicWand,
  ShieldCheck,
  SpinnerGap,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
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
  prefillCategory?: ItemCategory;
  prefillLocation?: string;
  targetMatchItemId?: string;
  submitLabel?: string;
  onSuccess?: (result: { item: ItemReport; matchesCount: number; matchId?: string }) => void;
  onCancel?: () => void;
}

export function ItemForm({
  itemType,
  initialItem,
  prefillCategory,
  prefillLocation,
  targetMatchItemId,
  submitLabel,
  onSuccess,
  onCancel,
}: ItemFormProps) {
  const { createReport, updateReport, uploadItemImage } = useApp();
  const { toast } = useToast();

  const [title, setTitle] = useState(initialItem?.title ?? '');
  const [category, setCategory] = useState<ItemCategory>(
    initialItem?.category ?? prefillCategory ?? 'Electronics'
  );
  const [description, setDescription] = useState(initialItem?.description ?? '');
  const [imageUrl, setImageUrl] = useState<string | null>(initialItem?.image_url ?? null);
  const [color, setColor] = useState(initialItem?.color ?? '');
  const [brand, setBrand] = useState(initialItem?.brand ?? '');
  const [itemDate, setItemDate] = useState(
    initialItem?.item_date ?? new Date().toISOString().split('T')[0]
  );
  const [location, setLocation] = useState(initialItem?.location ?? prefillLocation ?? '');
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
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    // Flexible validation: accept any amount of info as long as there is either a title/description or an image
    const hasTitle = title.trim().length >= 2;
    const hasDesc = description.trim().length >= 2;
    if (!hasTitle && !imageUrl) {
      next.title = 'Enter an item name (min 2 chars) or upload a photo.';
    }
    if (!hasDesc && !hasTitle && !imageUrl) {
      next.description = 'Add a brief description or attach a photo.';
    }
    if (!itemDate) next.itemDate = 'Please select the date.';
    if (location.trim().length < 2 && !latitude) {
      next.location = 'Please enter a general location or capture GPS coordinates.';
    }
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

  const handleAnalyzeWithAI = async () => {
    if (!imageUrl && !description.trim() && !title.trim()) {
      toast({
        title: 'Add a photo or short note first',
        description: 'Attach an image or type a few words so AI can extract details.',
        variant: 'info',
      });
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetch('/api/analyze-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: imageUrl,
          notes: `${title} ${description}`.trim(),
        }),
      });
      const data = (await res.json()) as {
        available?: boolean;
        hints?: {
          title?: string;
          category?: string;
          color?: string;
          brand?: string;
          description?: string;
        } | null;
      };

      if (!data.available || !data.hints) {
        toast({
          title: 'AI Auto-Fill Unavailable',
          description: 'No Gemini API key configured yet. Enter whatever details you have below.',
          variant: 'info',
        });
        return;
      }

      if (data.hints.title && !title.trim()) setTitle(data.hints.title);
      if (data.hints.category && ITEM_CATEGORIES.includes(data.hints.category as ItemCategory)) {
        setCategory(data.hints.category as ItemCategory);
      }
      if (data.hints.color && !color.trim()) setColor(data.hints.color);
      if (data.hints.brand && !brand.trim()) setBrand(data.hints.brand);
      if (data.hints.description && !description.trim()) setDescription(data.hints.description);

      toast({
        title: 'Details Extracted',
        description: 'Review the pre-filled fields and add any private verification clues.',
        variant: 'success',
      });
    } catch {
      toast({
        title: 'AI Extraction Skipped',
        description: 'Falling back to manual entry. Submit with whatever info you have.',
        variant: 'info',
      });
    } finally {
      setAnalyzing(false);
    }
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
          description: 'GPS coordinates added for precision proximity matching.',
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

    const resolvedTitle = title.trim() || `${category} Item (Photo Attached)`;
    const resolvedDesc =
      description.trim() || `Reported ${itemType} ${category.toLowerCase()} item: ${resolvedTitle}`;
    const resolvedLocation = location.trim() || 'GPS Location Recorded';

    const payload: NewItemInput = {
      item_type: itemType,
      title: resolvedTitle,
      category,
      description: resolvedDesc,
      image_url: imageUrl,
      color: color.trim(),
      brand: brand.trim(),
      item_date: itemDate,
      location: resolvedLocation,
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
            ? `Found ${res.matchesCreated} new potential match(es)!`
            : 'All active match scores have been refreshed.',
        variant: 'success',
      });
      onSuccess?.({ item: res.item, matchesCount: res.matchesCreated });
    } else {
      const res = await createReport(payload, { targetMatchItemId });
      setSubmitting(false);
      if (res.error || !res.item) {
        toast({ title: 'Submission Failed', description: res.error, variant: 'error' });
        return;
      }
      toast({
        title: `${itemType === 'lost' ? 'Lost' : 'Found'} Report Published`,
        description:
          res.matchesCreated.length > 0
            ? `Matching engine found ${res.matchesCreated.length} potential match(es)!`
            : 'Saved! You will be notified automatically when a matching report appears.',
        variant: 'success',
      });
      onSuccess?.({
        item: res.item,
        matchesCount: res.matchesCreated.length,
        matchId: res.matchesCreated[0]?.id,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <Card>
        <CardContent className="pt-6 space-y-5">
          {/* Image Upload First or Anytime */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Item Photo (optional, matching works with descriptions alone)</Label>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAnalyzeWithAI}
                disabled={analyzing}
              >
                {analyzing ? (
                  <SpinnerGap className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MagicWand className="h-3.5 w-3.5" weight="bold" />
                )}
                {analyzing ? 'Extracting...' : 'Auto-Fill from Photo / Notes'}
              </Button>
            </div>

            {imageUrl ? (
              <div className="relative flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] p-3">
                <img
                  src={imageUrl}
                  alt="Uploaded preview"
                  className="h-28 w-36 rounded-lg object-cover border border-[#DFDBD2] bg-white"
                />
                <div className="flex-1 text-center sm:text-left">
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D]">
                    <CheckCircle className="h-4 w-4" weight="fill" />
                    Image attached
                  </p>
                  <p className="mt-1 text-xs text-[#57534E]">
                    Visual preview will appear on registry cards and side-by-side match reviews.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setImageUrl(null)}
                  className="text-[#B93815] hover:text-[#9A2D10]"
                >
                  <Trash className="h-4 w-4" weight="bold" />
                  Remove
                </Button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D5D0C5] bg-[#FAF9F6] px-6 py-7 text-center hover:border-[#0D5C57] hover:bg-[#E7F3F2]/35 transition-colors">
                {uploading ? (
                  <SpinnerGap className="h-8 w-8 animate-spin text-[#0D5C57]" />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#E7F3F2] text-[#0D5C57]">
                    <Camera className="h-6 w-6" weight="duotone" />
                  </div>
                )}
                <span className="mt-2.5 text-sm font-semibold text-[#181816]">
                  {uploading ? 'Uploading image...' : 'Click to upload an item photo'}
                </span>
                <span className="mt-1 text-xs text-[#78756E] inline-flex items-center gap-1">
                  <UploadSimple className="h-3 w-3" weight="bold" />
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
              {errors.title && <p className="text-xs text-[#B93815]">{errors.title}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="item-category">Category *</Label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="flex h-10 w-full rounded-lg border border-[#D5D0C5] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#0D5C57] focus:outline-none focus:ring-2 focus:ring-[#0D5C57]/25"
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
            <Label htmlFor="item-description">Description &amp; Context</Label>
            <Textarea
              id="item-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share whatever details you remember: appearance, stickers, model, or surroundings. Private serial and phone numbers are redacted automatically."
              rows={3}
            />
            {errors.description && <p className="text-xs text-[#B93815]">{errors.description}</p>}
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
              {errors.itemDate && <p className="text-xs text-[#B93815]">{errors.itemDate}</p>}
            </div>
          </div>

          {/* Location & Optional Coordinates */}
          <div className="space-y-3 rounded-xl border border-[#DFDBD2] bg-[#FAF9F6] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="item-location">
                {itemType === 'lost' ? 'Last Seen Location *' : 'Found Location *'}
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDetectLocation}
                disabled={locating}
              >
                {locating ? (
                  <SpinnerGap className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Crosshair className="h-3.5 w-3.5 text-[#0D5C57]" weight="bold" />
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
            {errors.location && <p className="text-xs text-[#B93815]">{errors.location}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <Label htmlFor="item-lat" className="text-xs text-[#57534E]">
                  Latitude (optional)
                </Label>
                <Input
                  id="item-lat"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="e.g., 37.4275"
                  className="font-mono text-xs"
                />
                {errors.latitude && <p className="text-xs text-[#B93815]">{errors.latitude}</p>}
              </div>
              <div className="space-y-1">
                <Label htmlFor="item-lng" className="text-xs text-[#57534E]">
                  Longitude (optional)
                </Label>
                <Input
                  id="item-lng"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="e.g., -122.1697"
                  className="font-mono text-xs"
                />
                {errors.longitude && <p className="text-xs text-[#B93815]">{errors.longitude}</p>}
              </div>
            </div>
          </div>

          {/* Privacy-protected Distinguishing Features */}
          <div className="space-y-1.5 rounded-xl border border-[#B8DDD9] bg-[#E7F3F2]/50 p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#0D5C57]" weight="bold" />
              <Label htmlFor="item-features" className="text-[#0D5C57] font-semibold">
                Distinguishing Features (Private Verification Clue)
              </Label>
            </div>
            <p className="text-xs text-[#2E4F4C]">
              Hidden from public listings. Used to verify true ownership before handoff (e.g.,
              engraved initials, lockscreen wallpaper, hidden contents, unique sticker).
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
            <div className="space-y-2">
              <Label htmlFor="custody-location">Current Custody Location *</Label>
              <Input
                id="custody-location"
                value={custodyLocation}
                onChange={(e) => setCustodyLocation(e.target.value)}
                placeholder="e.g., Student Union Lost & Found Desk, or With Finder"
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  'With Finder (campus handoff)',
                  'Main Security Desk',
                  'Library Front Counter',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCustodyLocation(preset)}
                    className="rounded-md border border-[#DFDBD2] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#52504B] hover:border-[#0D5C57] hover:text-[#0D5C57] transition-colors cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {errors.custodyLocation && (
                <p className="text-xs text-[#B93815]">{errors.custodyLocation}</p>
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
                className="flex h-10 w-full rounded-lg border border-[#D5D0C5] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#0D5C57] focus:outline-none focus:ring-2 focus:ring-[#0D5C57]/25"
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
              <SpinnerGap className="h-4 w-4 animate-spin" />
              Running Matching Engine...
            </>
          ) : (
            submitLabel ??
            (itemType === 'lost'
              ? 'Submit Lost Report & Find Matches'
              : 'Submit Found Report & Notify Matches')
          )}
        </Button>
      </div>
    </form>
  );
}
