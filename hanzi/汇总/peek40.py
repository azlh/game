import openpyxl
wb=openpyxl.load_workbook("125部件拼字总表_v8.xlsx")
print([(s.title,s.max_row,s.max_column) for s in wb])
f=wb["拼法反查"]
print("表头",[f.cell(1,j).value for j in range(1,10)])
rows=[]
for i in range(2,f.max_row+1):
    vals=[f.cell(i,j).value for j in range(1,9)]
    rows.append(vals)
filled=[r for r in rows if r[5]]
print("总行",len(rows),"有拼法列",len(filled))
for r in rows[:3]+rows[697:707]+rows[-3:]:
    print([str(x)[:30] for x in r])
# 判断哪些行是用户手填（有内容但类型/备注 空？）
t=wb["待办口径"]
for i in range(t.max_row-3,t.max_row+1): print("待办",[str(t.cell(i,j).value)[:80] for j in range(1,5)])
print(wb.sheetnames)
