// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@phosphor-icons/react', () => {
  const Icon = ({ className }: { className?: string }) => (
    <svg aria-hidden="true" className={className} />
  );
  return {
    ArrowCounterClockwise: Icon,
    ArrowLeft: Icon,
    ArrowRight: Icon,
    Bell: Icon,
    CalendarBlank: Icon,
    Camera: Icon,
    CaretDown: Icon,
    CheckCircle: Icon,
    Checks: Icon,
    Compass: Icon,
    Crosshair: Icon,
    Database: Icon,
    EnvelopeSimple: Icon,
    FilePlus: Icon,
    FloppyDisk: Icon,
    FolderOpen: Icon,
    GitMerge: Icon,
    House: Icon,
    Info: Icon,
    Key: Icon,
    List: Icon,
    Lock: Icon,
    MagicWand: Icon,
    MagnifyingGlass: Icon,
    MapPin: Icon,
    Package: Icon,
    PaperPlaneRight: Icon,
    PencilSimple: Icon,
    Prohibit: Icon,
    Shield: Icon,
    ShieldCheck: Icon,
    ShieldWarning: Icon,
    SignOut: Icon,
    SpinnerGap: Icon,
    Tag: Icon,
    Trash: Icon,
    UploadSimple: Icon,
    User: Icon,
    UserCheck: Icon,
    UserPlus: Icon,
    Users: Icon,
    WarningCircle: Icon,
    X: Icon,
    XCircle: Icon,
  };
});

import App from '@/App';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  const proto = Object.getPrototypeOf(el);
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  descriptor?.set?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });
}

describe('LostAndFound End-to-End User Flows', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  const mountApp = async (path = '/') => {
    window.history.pushState({}, '', path);
    await act(async () => {
      root.render(<App />);
    });
    await flush();
  };

  it('renders Landing Page, stats, and privacy-protected item modal', async () => {
    await mountApp('/');

    expect(container.textContent).toContain("Lost something? Let's bring it back.");
    expect(container.textContent).toContain('Items Reported');
    expect(container.textContent).toContain('Items Matched');
    expect(container.textContent).toContain('Items Recovered');

    // Click View Details on an item not owned by Elena (e.g. Marcus's AirPods Found or Keys)
    const buttons = Array.from(container.querySelectorAll('button'));
    const viewDetailsBtn = buttons.find((b) => b.textContent?.includes('View Details'));
    expect(viewDetailsBtn).toBeTruthy();

    await act(async () => {
      viewDetailsBtn!.click();
    });
    await flush();

    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();
    expect(dialog?.textContent).toContain('Distinguishing Ownership Clues');
  });

  it('supports Browse Items filtering and search', async () => {
    await mountApp('/browse?type=found');

    const typeSelect = container.querySelector(
      'select[aria-label="Filter by Lost or Found"]'
    ) as HTMLSelectElement;
    expect(typeSelect.value).toBe('found');

    const searchInput = container.querySelector(
      'input[placeholder*="Search item name"]'
    ) as HTMLInputElement;
    await act(async () => {
      setNativeValue(searchInput, 'Hydro Flask');
    });
    await flush();

    // Water bottle matches brand Hydro Flask
    expect(container.textContent).toContain('Sky Blue Insulated Water Bottle');
    expect(container.textContent).not.toContain('Bellroy');

    const resetBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Reset Filters')
    );
    expect(resetBtn).toBeTruthy();
    await act(async () => {
      resetBtn!.click();
    });
    await flush();
    expect(container.textContent).toContain('Showing');
  });

  it(
    'runs Report Lost -> Auto AI Match -> Verification -> Approval -> Recovery end-to-end',
    async () => {
      await mountApp('/dashboard');

    // Switch Demo User to Marcus Chen so his new Lost Water Bottle matches Elena's Found Water Bottle
    const switcher = container.querySelector(
      'select[aria-label="Switch demo account"]'
    ) as HTMLSelectElement;
    expect(switcher).toBeTruthy();

    await act(async () => {
      setNativeValue(switcher, 'demo-user-2');
    });
    await flush();
    expect(container.textContent).toContain('Welcome back, Faisal');

    // Navigate to Report Lost
    const reportLostLink = Array.from(container.querySelectorAll('a')).find(
      (a) => a.getAttribute('href') === '/report-lost'
    );
    await act(async () => {
      reportLostLink!.click();
    });
    await flush();
    expect(window.location.pathname).toBe('/report-lost');

    // Fill Report Lost form to match Elena's Found Sky Blue Water Bottle
    const titleInput = container.querySelector('#item-title') as HTMLInputElement;
    const categorySelect = container.querySelector('#item-category') as HTMLSelectElement;
    const descInput = container.querySelector('#item-description') as HTMLTextAreaElement;
    const colorInput = container.querySelector('#item-color') as HTMLInputElement;
    const brandInput = container.querySelector('#item-brand') as HTMLInputElement;
    const dateInput = container.querySelector('#item-date') as HTMLInputElement;
    const locInput = container.querySelector('#item-location') as HTMLInputElement;
    const featuresInput = container.querySelector('#item-features') as HTMLTextAreaElement;

    await act(async () => {
      setNativeValue(titleInput, 'Sky Blue Insulated Water Bottle');
      setNativeValue(categorySelect, 'Accessories');
      setNativeValue(
        descInput,
        'Lost my sky blue 32 oz stainless steel water bottle in Lecture Hall B12 after seminar.'
      );
      setNativeValue(colorInput, 'Blue');
      setNativeValue(brandInput, 'Hydro Flask');
      setNativeValue(dateInput, '2026-12-11');
      setNativeValue(locInput, 'Gates Lecture Hall B12');
      setNativeValue(featuresInput, 'Hexagonal geometric sticker near base');
    });
    await flush();

    const submitBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Submit Lost Report')
    );
    expect(submitBtn).toBeTruthy();
    await act(async () => {
      submitBtn!.click();
    });
    await flush();

    // Verify AI match was automatically detected!
    expect(container.textContent).toContain('Lost Report Published: Sky Blue Insulated Water Bottle');
    expect(container.textContent).toContain('View AI Matches');

    // Click View AI Matches
    const viewMatchesLink = Array.from(container.querySelectorAll('a')).find(
      (a) => a.getAttribute('href') === '/matches'
    );
    await act(async () => {
      viewMatchesLink!.click();
    });
    await flush();
    expect(container.textContent).toContain('Sky Blue Insulated Water Bottle');

    // Open Match Details for the newly created match (first "View Match" link)
    const viewMatchLink = Array.from(container.querySelectorAll('a')).find((a) =>
      a.textContent?.includes('View Match')
    );
    expect(viewMatchLink).toBeTruthy();
    await act(async () => {
      viewMatchLink!.click();
    });
    await flush();
    expect(window.location.pathname).toMatch(/^\/matches\//);

    // Submit ownership verification request as Marcus
    const proofInput = container.querySelector('#proof-msg') as HTMLTextAreaElement;
    expect(proofInput).toBeTruthy();
    await act(async () => {
      setNativeValue(proofInput, 'It has a hexagonal geometric sticker near the bottom.');
    });
    const sendProofBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Send Verification Request')
    );
    await act(async () => {
      sendProofBtn!.click();
    });
    await flush();
    expect(container.textContent).toContain('It has a hexagonal geometric sticker near the bottom.');

    // Switch to Elena (receiver) and approve the verification
    const switcher2 = container.querySelector(
      'select[aria-label="Switch demo account"]'
    ) as HTMLSelectElement;
    await act(async () => {
      setNativeValue(switcher2, 'demo-user-1');
    });
    await flush();

    const approveBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Approve Ownership')
    );
    expect(approveBtn).toBeTruthy();
    await act(async () => {
      approveBtn!.click();
    });
    await flush();
    expect(container.textContent).toContain('Ownership Verified!');
    expect(container.textContent).toContain('With Finder (available for campus handoff)');

    // Mark Found Item Returned as Elena (owner of found item)
    const markReturnedBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Mark Found Item Returned')
    );
    expect(markReturnedBtn).toBeTruthy();
    await act(async () => {
      markReturnedBtn!.click();
    });
    await flush();

    // Go to My Reports and check edit + profile sync
    const myReportsLink = Array.from(container.querySelectorAll('a')).find(
      (a) => a.getAttribute('href') === '/my-reports'
    );
    await act(async () => {
      myReportsLink!.click();
    });
    await flush();
    expect(container.textContent).toContain('Recovered');
  }, 15000);

  it('enforces Admin RBAC and supports Admin moderation', async () => {
    // Default user Elena has role 'user' -> should be blocked from /admin
    await mountApp('/admin');
    expect(container.textContent).toContain('Admin Access Required');

    // Switch to Admin account -> should render Admin Console
    const switcher = container.querySelector(
      'select[aria-label="Switch demo account"]'
    ) as HTMLSelectElement;
    await act(async () => {
      setNativeValue(switcher, 'demo-admin-1');
    });
    await flush();

    expect(container.textContent).toContain('Admin Console');
    expect(container.textContent).toContain('Manage Reported Content');

    // Test Remove from Feed -> Restore
    const removeBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Remove from Feed')
    );
    expect(removeBtn).toBeTruthy();
    await act(async () => {
      removeBtn!.click();
    });
    await flush();

    const restoreBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Restore')
    );
    expect(restoreBtn).toBeTruthy();
    await act(async () => {
      restoreBtn!.click();
    });
    await flush();
  });

  it('supports Notifications mark read, Profile update, and Sign out -> Login flow', async () => {
    await mountApp('/notifications');
    const markAllBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Mark All as Read')
    );
    expect(markAllBtn).toBeTruthy();
    await act(async () => {
      markAllBtn!.click();
    });
    await flush();
    expect(container.textContent).toContain('Unread (0)');

    // Visit Profile and edit name
    const profileLink = Array.from(container.querySelectorAll('a')).find(
      (a) => a.getAttribute('href') === '/profile'
    );
    await act(async () => {
      profileLink!.click();
    });
    await flush();
    const nameInput = container.querySelector('#prof-name') as HTMLInputElement;
    await act(async () => {
      setNativeValue(nameInput, 'Abdul Wasay-Updated');
    });
    const saveBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Save Changes')
    );
    await act(async () => {
      saveBtn!.click();
    });
    await flush();
    expect(container.textContent).toContain('Abdul Wasay-Updated');

    // Sign out and verify redirect -> click Login -> quick demo sign in
    const signOutBtn = container.querySelector('button[aria-label="Sign out"]') as HTMLButtonElement;
    await act(async () => {
      signOutBtn.click();
    });
    await flush();
    expect(window.location.pathname).toBe('/');

    const loginLink = Array.from(container.querySelectorAll('a')).find(
      (a) => a.getAttribute('href') === '/login'
    );
    expect(loginLink).toBeTruthy();
    await act(async () => {
      loginLink!.click();
    });
    await flush();
    expect(window.location.pathname).toBe('/login');

    const quickToggle = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Quick Demo Access')
    );
    if (quickToggle) {
      await act(async () => {
        quickToggle.click();
      });
      await flush();
    }

    const demoUserBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Demo User')
    );
    expect(demoUserBtn).toBeTruthy();
    await act(async () => {
      demoUserBtn!.click();
    });
    await flush();
    expect(window.location.pathname).toBe('/dashboard');
  });

  it('supports Report Found Item and My Reports Edit recalculation', async () => {
    await mountApp('/report-found');
    expect(container.textContent).toContain('Report a Found Item');

    const titleInput = container.querySelector('#item-title') as HTMLInputElement;
    const categorySelect = container.querySelector('#item-category') as HTMLSelectElement;
    const descInput = container.querySelector('#item-description') as HTMLTextAreaElement;
    const colorInput = container.querySelector('#item-color') as HTMLInputElement;
    const brandInput = container.querySelector('#item-brand') as HTMLInputElement;
    const dateInput = container.querySelector('#item-date') as HTMLInputElement;
    const locInput = container.querySelector('#item-location') as HTMLInputElement;
    const custodyInput = container.querySelector('#custody-location') as HTMLInputElement;

    await act(async () => {
      setNativeValue(titleInput, 'Silver House Keys with Tile Tracker');
      setNativeValue(categorySelect, 'Keys');
      setNativeValue(
        descInput,
        'Found a set of silver house keys with an indigo Tile tracker fob near the recreation track.'
      );
      setNativeValue(colorInput, 'Silver');
      setNativeValue(brandInput, 'Tile');
      setNativeValue(dateInput, '2026-12-11');
      setNativeValue(locInput, 'Recreation Center Track');
      setNativeValue(custodyInput, 'Rec Center Front Desk');
    });
    await flush();

    const submitBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Submit Found Report')
    );
    await act(async () => {
      submitBtn!.click();
    });
    await flush();

    expect(container.textContent).toContain('Found Report Published: Silver House Keys with Tile Tracker');
    expect(container.textContent).toContain('Inspect AI Matches');

    // Navigate to My Reports and open Edit modal
    const myReportsLink = Array.from(container.querySelectorAll('a')).find(
      (a) => a.getAttribute('href') === '/my-reports'
    );
    await act(async () => {
      myReportsLink!.click();
    });
    await flush();

    const editBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Edit')
    );
    expect(editBtn).toBeTruthy();
    await act(async () => {
      editBtn!.click();
    });
    await flush();

    const modal = document.body.querySelector('[role="dialog"]');
    expect(modal?.textContent).toContain('Edit Report');
    const saveEditBtn = Array.from(document.body.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Save & Recalculate Matches')
    );
    expect(saveEditBtn).toBeTruthy();
    await act(async () => {
      saveEditBtn!.click();
    });
    await flush();
  });
});
