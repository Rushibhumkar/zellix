import { useEmployeeDropdown } from "../../../hooks/useEmployeeDropdown";
import { useMyInfinite } from "../../../hooks/useMyInfinite"
import { useMyQuery } from "../../../hooks/useMyQuery"

export const useGetExpensesList = ({ search }) => {
    return useMyInfinite({
        url: 'api/lead/getExpenses',
        pramsObj: { search },
        queryKeyName: 'incentive'
    })
}

export const useGetExpensesDetail = ({ id }) => {
    return useMyQuery({
        url: `api/lead/get-expenses/${id}`,
        queryKeyName: ['getExpensesDetail', id],
        enabled: !!id
    })
}


export const useGetExpenseCategoryList = ({ search }) => {
    return useMyInfinite({
        url: 'api/lead/get-all-category',
        pramsObj: { search },
        queryKeyName: 'getExpenseCategoryList'
    })
}

export const useGetExpenseCategoryDetail = ({ id }) => {
    return useMyQuery({
        url: `api/lead/get-category/${id}`,
        queryKeyName: ['getExpenseCategoryDetail', id],
        enabled: !!id
    })
}

//all approved users
export const useGetApprovedUsers = ({ search }) => useEmployeeDropdown({
    params: { search, status: "approved", dropdown: true },
    queryKey: "getApprovedUser",
})

export const useGetUserByRole = () => useEmployeeDropdown({
    url: "api/lead/getUserByRole",
    params: { role: "sup_admin, sr_manager" },
    queryKey: "getUserByRole",
})
