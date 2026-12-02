import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface User {
    employeeCode: string;
    fullName: string;
    sessionVersion: number;
    remember?: boolean;
  }

  interface Session {
    user: {
      id: string;
      employeeCode: string;
      fullName: string;
      sessionVersion: number;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId: string;
    employeeCode: string;
    fullName: string;
    sessionVersion: number;
    // Ghi nhớ đăng nhập trên web; phiên cũ trước 02/12/2026 không có thì coi như không ghi nhớ.
    remember?: boolean;
    // Giây Unix của lần dùng gần nhất, để thoát khi bỏ không quá 12 giờ.
    lastActive?: number;
  }
}
