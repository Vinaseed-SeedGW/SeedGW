import Image from 'next/image';
import { phoneHref, type SupportContacts } from '@seedgw/contracts/support-notify';

type Contact = {
  key: string;
  image: string;
  imageAlt: string;
  title: string;
  value: string;
  href: string;
  action: string;
  external?: boolean;
};

function toContacts({ zaloLink, phone, contactEmail }: SupportContacts): Contact[] {
  const contacts: Contact[] = [];
  if (zaloLink) {
    contacts.push({
      key: 'zalo',
      image: '/ho-tro/zalo.svg',
      imageAlt: 'Zalo',
      title: 'Zalo',
      value: zaloLink.replace(/^https:\/\//, ''),
      href: zaloLink,
      action: 'Nhắn Zalo',
      external: true,
    });
  }
  if (phone) {
    contacts.push({
      key: 'phone',
      image: '/ho-tro/dien-thoai.svg',
      imageAlt: 'Điện thoại',
      title: 'Điện thoại',
      value: phone,
      href: phoneHref(phone),
      action: 'Gọi ngay',
    });
  }
  if (contactEmail) {
    contacts.push({
      key: 'email',
      image: '/ho-tro/email.svg',
      imageAlt: 'Email',
      title: 'Email',
      value: contactEmail,
      href: `mailto:${contactEmail}`,
      action: 'Gửi email',
    });
  }
  return contacts;
}

/** Thẻ liên hệ trên trang Hỗ trợ: Zalo, điện thoại, email lấy từ Quản trị, Tham số; trường trống là ẩn thẻ. */
export function SupportContactCards({ contacts }: { contacts: SupportContacts }) {
  const items = toContacts(contacts);
  if (items.length === 0) {
    return (
      <p className="rounded-md border border-border bg-surface px-4 py-3 text-text-muted">
        Quản trị chưa nhập Zalo, số điện thoại hay email hỗ trợ. Bạn gửi yêu cầu ở form bên dưới.
      </p>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.key}>
          <a
            href={item.href}
            target={item.external ? '_blank' : undefined}
            rel={item.external ? 'noreferrer' : undefined}
            className="group flex h-full items-center gap-4 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-brand hover:bg-brand-soft focus-visible:border-brand"
          >
            <Image
              src={item.image}
              alt={item.imageAlt}
              width={64}
              height={64}
              unoptimized
              className="flex-none"
            />
            <span className="grid min-w-0 gap-0.5">
              <span className="text-lg font-bold">{item.title}</span>
              <span className="break-all text-text-muted">{item.value}</span>
              <span className="font-bold text-brand group-hover:underline group-focus-visible:underline">
                {item.action}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
