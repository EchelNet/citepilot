"use client";

import Modal from "../ui/Modal";

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SubscriptionModal({ isOpen, onClose }: SubscriptionModalProps) {
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Upgrade with Formatly"
      description="Your Formatly subscription unlocks CitePilot's paid audit features."
      bodyClassName="p-6 sm:p-8"
    >
      <p className="mb-6 text-sm text-[#221d16]">
        Choose a Formatly plan, then sign in to CitePilot with the same account.
      </p>
      <a
        href="https://formatlyapp.com/pricing"
        className="block w-full rounded-lg bg-[#1E5E4B] px-4 py-3 text-center text-sm font-semibold text-white hover:bg-[#174A3B]"
      >
        View Formatly plans
      </a>
    </Modal>
  );
}
