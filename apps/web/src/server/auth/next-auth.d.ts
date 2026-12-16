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
      /** Cách đăng nhập của phiên: mật khẩu SeedGW hoặc VNS-SSO (16/12/2026). */
      authMethod: 'password' | 'sso';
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
    // Phiên trước 16/12/2026 không có thì coi như đăng nhập bằng mật khẩu.
    authMethod?: 'password' | 'sso';
    // Giây Unix của lần dùng gần nhất, để thoát khi bỏ không quá 12 giờ.
    lastActive?: number;
  }
}
