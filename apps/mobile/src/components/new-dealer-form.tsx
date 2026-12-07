import { StyleSheet, View } from 'react-native';
import { newDealerInput, type NewDealerInput } from '@seedgw/contracts/dealer-proposals';
import { COLORS, FONT, SPACE } from '../theme';
import { Text, TextInput } from './text';

// Đề xuất điểm check-in mới tại chỗ (M10). Ảnh, toạ độ, giờ lấy từ lượt check-in vừa chụp.
// A11 (07/12/2026): chỉ còn tên và địa chỉ, không hỏi số điện thoại, chủ cửa hàng, mã số thuế, cấp.

export type NewDealerDraft = {
  name: string;
  address: string;
  note: string;
};

export function emptyNewDealerDraft(address: string | null): NewDealerDraft {
  return { name: '', address: address ?? '', note: '' };
}

/** Kiểm tra như máy chủ. Trả lỗi đầu tiên để hiện cho nhân viên, hoặc dữ liệu đã chuẩn hoá. */
export function validateNewDealer(
  draft: NewDealerDraft,
): { ok: true; data: NewDealerInput } | { ok: false; message: string } {
  const parsed = newDealerInput.safeParse({ name: draft.name, address: draft.address });
  if (parsed.success) return { ok: true, data: parsed.data };
  return { ok: false, message: parsed.error.issues[0]?.message ?? 'Thông tin điểm chưa hợp lệ' };
}

function Field({
  label,
  value,
  onChange,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        accessibilityLabel={label}
        style={[styles.input, multiline && styles.inputMultiline]}
        multiline={multiline}
        autoCapitalize="words"
      />
    </>
  );
}

export function NewDealerForm({
  value,
  onChange,
}: {
  value: NewDealerDraft;
  onChange: (next: NewDealerDraft) => void;
}) {
  const set = (key: keyof NewDealerDraft) => (next: string) => onChange({ ...value, [key]: next });
  return (
    <View style={styles.form}>
      <Text style={styles.title}>Đề xuất điểm check-in mới</Text>
      <Text style={styles.hint}>
        Sau khi được duyệt, điểm mới hiện trong danh sách điểm gần bạn. Lượt này được lưu như một
        lượt check-in.
      </Text>
      <Field label="Tên điểm (bắt buộc)" value={value.name} onChange={set('name')} />
      <Field label="Địa chỉ (bắt buộc)" value={value.address} onChange={set('address')} multiline />
      <Field label="Ghi chú" value={value.note} onChange={set('note')} multiline />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { padding: SPACE.lg, gap: SPACE.sm },
  title: { fontSize: 17, fontWeight: FONT.bold, color: COLORS.brand },
  hint: { fontSize: 14, color: COLORS.textMuted },
  label: { fontSize: 14, color: COLORS.textMuted },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: SPACE.md,
    fontSize: 16,
    color: COLORS.text,
  },
  inputMultiline: { minHeight: 80, paddingTop: SPACE.sm, textAlignVertical: 'top' },
});
