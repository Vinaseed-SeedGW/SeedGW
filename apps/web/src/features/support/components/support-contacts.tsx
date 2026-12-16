import { ArrowUpRight } from 'lucide-react';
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
      <p className="tech-panel rounded-2xl px-4 py-3 text-text-muted">
        Quản trị chưa nhập Zalo, số điện thoại hay email hỗ trợ. Bạn gửi yêu cầu ở form bên dưới.
      </p>
    );
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <li
          key={item.key}
          className={`tech-reveal ${index === 1 ? 'tech-delay-1' : index === 2 ? 'tech-delay-2' : ''}`}
        >
          <a
            href={item.href}
            target={item.external ? '_blank' : undefined}
            rel={item.external ? 'noreferrer' : undefined}
            className="tech-card group flex h-full items-center gap-4 rounded-2xl p-4.5 focus-visible:border-tech-emerald"
          >
            <div className="flex size-16 flex-none items-center justify-center rounded-2xl bg-tech-tint/80 p-2 transition-transform duration-200 group-hover:scale-105">
              <Image
                src={item.image}
                alt={item.imageAlt}
                width={52}
                height={52}
                unoptimized
                className="flex-none"
              />
            </div>
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="text-lg font-bold text-text">{item.title}</span>
              <span className="text-sm break-all text-text-muted">{item.value}</span>
              <span className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-brand group-hover:text-tech-emerald">
                <span>{item.action}</span>
                <ArrowUpRight
                  size={15}
                  aria-hidden
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
